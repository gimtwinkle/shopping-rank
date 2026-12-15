# 데이터 모델 초안

대상은 PostgreSQL/Supabase다. [아키텍처](ARCHITECTURE.md) · [가격 비교 정의](FEATURES.md)

| 테이블 | 핵심 필드 | 관계와 제약 |
| --- | --- | --- |
| `categories` | `id`, `slug`, `name`, `parent_id` | `slug` 유일, 상위 카테고리 선택 |
| `products` | `id`, `category_id`, `slug`, `brand`, `name`, `manufacturer_part_number` | 상품 마스터, `slug` 유일 |
| `product_variants` | `id`, `product_id`, `gtin`, `option_key`, `option_values` | 용량·색상·사이즈·구성 단위, `product_id + option_key` 유일 |
| `providers` | `id`, `code`, `capabilities`, `policy_status` | API나 계약 데이터 출처, `code` 유일 |
| `offers` | `id`, `provider_id`, `external_offer_id`, `seller_name`, `store_code`, `title`, `source_url`, `affiliate_url`, `last_seen_at` | `provider_id + external_offer_id` 유일, 판매처와 데이터 제공처 식별 |
| `offer_matches` | `offer_id`, `variant_id`, `status`, `method`, `evidence`, `reviewed_at` | 판매건당 확정 옵션은 최대 1개, 미확정은 가격 비교 제외 |
| `price_observations` | `id`, `offer_id`, `observed_at`, `currency`, `item_price`, `shipping_fee`, `membership_price`, `coupon_price`, `conditions` | 공급자 저장 권한 확인 후 적재, `offer_id + observed_at` 유일 |
| `ranking_snapshots`, `ranking_items` | 지표·출처·집계 기간·카테고리·스냅샷 시각 및 상품·순위 | 지표 확보 시 추가, 동일 스냅샷의 순위 중복 금지 |
| `saved_products` | `user_id`, `product_id`, `created_at` | 계정 단계에 추가, 사용자·상품 조합 유일 |
| `offer_discounts` | `id`, `offer_id`, `kind`, `eligibility_code`, `amount`, `minimum_subtotal`, `stacks_with_membership`, `valid_from`, `valid_until` | 제안. 할인 종류는 회원·카드·쿠폰. 판매건·옵션·기간을 확인하고 누락 규칙은 미확인으로 취급한다. |
| `purchase_records` | `id`, `user_id`, `product_name`, `purchased_on`, `store_name`, `variant_id`, `source` | 제안. 상품명·구매일·쇼핑몰이 직접 입력의 기본값이다. 카탈로그 연결 `variant_id`는 선택이며 `source`는 `manual`부터 지원한다. |

### 저장 및 조회 규칙

- 내부 ID는 UUID, 가격은 KRW 원 단위 정수, 시각은 `timestamptz`로 저장한다. 누락 값은 `NULL`이며 0원과 구분한다. 금액은 음수 방지 제약을 적용한다.
- 일반 실구매가는 유효한 해당 옵션의 가격과 배송비가 확인되면 계산한다. 정책이 허용하는 최신 관측값을 조회하며, 가격 이력의 보존 일수는 공급자 계약을 따른다.
- 매칭 상태는 `pending`, `confirmed`, `rejected`로 관리한다. 근거에는 일치 식별자와 검증한 옵션을 남긴다. 같은 제품명이라도 ‘4g 1개’와 ‘4g 2개입’은 별도 옵션이다.
- 인덱스 초기 후보는 카테고리별 상품 조회, GTIN 조회, 옵션별 확정 매칭, 판매처별 최신 가격이다.
- 샘플은 별도 fixture로 관리한다. 로그인 없는 비교함과 찜의 데이터는 초기 세션에 한정한다. 계정 도입 시 사용자 데이터에 RLS를 적용하고, 취향·이력은 동의 및 삭제 기능과 함께 확장한다.
- 할인 자격 선택은 결제카드 번호 없이 보유 여부로 처리한다. 예상 결제액은 확인된 일반 상품가에서 적용 가능한 할인을 차감하고 확인된 배송비를 더해 계산한다. 선택된 할인 조건을 일반 가격 관측값과 혼합하지 않는다.
- 구매 기록의 `purchased_on`은 사용자가 확인한 날짜다. 경과 기간은 조회 시 계산한다. 동일 상품 안내에는 검증된 옵션 연결을 사용하고, 유사 상품은 공통 카테고리·용도·특징 등 별도 근거를 요구한다. 구매 기록의 수정·삭제를 지원하며 배송지·결제 식별번호는 초기 기록 범위에서 제외한다.
- 가입 단계에는 소셜 계정 연결과 필요한 약관 동의 기록만 모델링한다. 별도 아이디·비밀번호나 닉네임·성별·생년월일·관심 브랜드를 초기 필드로 추가하지 않는다. 비회원 임시 데이터와 회원 영구 저장 데이터의 소유권을 구분한다. 계정 연동 이후의 필드와 보존 범위는 인증·약관 요건을 확정할 때 결정한다.
