import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Image, Keyboard, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { markets, sampleProducts, searchSampleProducts, type SampleProduct } from './sample-products';

const won = (price: number) => `${price.toLocaleString('ko-KR')}원`;
type Market = (typeof markets)[number];
type Screen = '홈' | '랭킹' | '검색' | '찜' | '마이';
const icons = {
  home: require('./assets/nav-home.png'),
  rank: require('./assets/nav-rank.png'),
  search: require('./assets/nav-search.png'),
  heart: require('./assets/nav-heart.png'),
  profile: require('./assets/nav-profile.png'),
};
const navigation: { name: Screen; icon: number }[] = [
  { name: '홈', icon: icons.home },
  { name: '랭킹', icon: icons.rank },
  { name: '검색', icon: icons.search },
  { name: '찜', icon: icons.heart },
  { name: '마이', icon: icons.profile },
];
const marketLogos: Record<Market, number> = {
  쿠팡: require('./assets/market-coupang.jpg'),
  '네이버 스토어': require('./assets/market-naverplus.jpg'),
};

function MarketMark({ market, large = false }: { market: Market; large?: boolean }) {
  if (market === '쿠팡') {
    const size = large ? 43 : 22;
    return (
      <View accessible={!large} accessibilityRole="image" accessibilityLabel={market} style={[styles.mark, large && styles.largeMark, styles.coupangTile]}>
        <View style={[styles.coupangCrop, { height: size * 0.32 }]}>
          <Image
            source={marketLogos[market]}
            resizeMode="stretch"
            style={{ position: 'absolute', width: size * 3.3, height: size * 1.7325, left: -size * 1.15, top: -size * 0.70625 }}
          />
        </View>
      </View>
    );
  }

  return (
    <Image
      accessible={!large}
      accessibilityLabel={market}
      source={marketLogos[market]}
      resizeMode="cover"
      style={[styles.mark, large && styles.largeMark]}
    />
  );
}

function RankedProduct({ product, rank, wow, saved, onSave }: {
  product: SampleProduct;
  rank?: number;
  wow: boolean;
  saved: boolean;
  onSave: () => void;
}) {
  return (
    <View style={styles.result}>
      <View style={styles.resultRow}>
        {rank !== undefined && <Text style={[styles.rank, rank === 1 && styles.red]}>{rank}<Text style={styles.rankUnit}>위</Text></Text>}
        <Image accessibilityLabel={`${product.name} 샘플 이미지`} source={product.image} style={styles.resultImage} />
        <View style={styles.resultInfo}>
          <Text style={styles.productName}>{product.name}</Text>
          <Text style={styles.muted}>{product.category}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.resultPrice}>{won(product.coupangPrice)}</Text>
            <Text style={styles.priceTag}>쿠팡 일반가</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={saved ? '찜 해제' : '상품 찜하기'} onPress={onSave} style={styles.heartButton}>
          <Text style={[styles.heart, saved && styles.red]}>{saved ? '♥' : '♡'}</Text>
        </Pressable>
      </View>
      <View style={styles.offers}>
        <View style={styles.offer}>
          <MarketMark market="네이버 스토어" />
          <Text style={styles.offerPrice}>네이버 스토어</Text>
          <Text style={styles.offerPrice}>{product.naverPrice === undefined ? '가격 정보 없음' : won(product.naverPrice)}</Text>
        </View>
      </View>
      {wow && product.wowPrice !== undefined && (
        <View style={styles.wowPrice}>
          <Text style={styles.red}>쿠팡 와우 회원가</Text>
          <Text style={styles.offerPrice}>{won(product.wowPrice)}</Text>
        </View>
      )}
    </View>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('홈');
  const [input, setInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [wow, setWow] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const featured = sampleProducts.slice(0, 3);
  const matches = keyword ? searchSampleProducts(keyword) : sampleProducts;
  const ranked = [...matches].sort((a, b) => a.coupangPrice - b.coupangPrice).slice(0, 10);

  function openRanking(query = '') {
    setInput(query);
    setKeyword(query);
    setScreen('랭킹');
    Keyboard.dismiss();
  }

  function toggleSaved(id: string) {
    setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function renderSearch() {
    return (
      <View style={styles.searchBar}>
        <Image source={icons.search} style={styles.searchIcon} />
        <TextInput
          accessibilityLabel="상품 키워드" placeholder="찾고 싶은 상품을 검색해보세요"
          placeholderTextColor="#77716d" value={input} onChangeText={setInput}
          maxLength={100} returnKeyType="search" onSubmitEditing={() => openRanking(input.trim())}
          style={styles.input}
        />
        <Pressable accessibilityRole="button" onPress={() => openRanking(input.trim())} style={styles.searchButton}>
          <Text style={styles.searchButtonLabel}>검색</Text>
        </Pressable>
      </View>
    );
  }

  function renderWow() {
    return (
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: wow }} onPress={() => setWow((value) => !value)} style={[styles.wowToggle, wow && styles.activeChip]}>
        <Text style={wow ? styles.activeLabel : styles.chipLabel}>{wow ? '☑' : '☐'} 쿠팡 와우 회원</Text>
      </Pressable>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.shell}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="홈" onPress={() => setScreen('홈')}>
            <Text style={styles.brand}>며뒤?</Text>
          </Pressable>
          <Text style={styles.tagline}>쇼핑랭크</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="찜한 상품 보기" onPress={() => setScreen('찜')} style={styles.headerHeart}>
            <Text style={styles.heart}>{saved.length > 0 ? '♥' : '♡'}</Text>
          </Pressable>
        </View>
        <ScrollView key={screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {screen === '홈' && (
            <>
              <View style={styles.intro}>
                <Text style={styles.eyebrow}>내가 지금 사려는 이거,</Text>
                <Text accessibilityRole="header" style={styles.heroTitle}>지금 몇 위야?</Text>
                <View style={styles.underline} />
              </View>
              {renderSearch()}
              <View style={styles.chipRow}>
                {['전체', '립밤', '텀블러', '이어폰'].map((category) => (
                  <Pressable key={category} accessibilityRole="button" onPress={() => openRanking(category === '전체' ? '' : category)} style={[styles.chip, category === '전체' && styles.activeChip]}>
                    <Text style={category === '전체' ? styles.activeLabel : styles.chipLabel}>{category}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable accessibilityRole="button" onPress={() => openRanking()} style={styles.banner}>
                <View style={styles.bannerCopy}>
                  <Text style={styles.bannerTitle}>쿠팡 상품 기준{'\n'}네이버 가격 비교</Text>
                  <Text style={styles.muted}>동일 상품의 스토어 가격 비교 · 샘플</Text>
                </View>
                <View style={styles.marketStack}>
                  {markets.map((name, index) => (
                    <View key={name} style={[styles.bannerTile, { transform: [{ rotate: ['-12deg', '12deg', '-8deg'][index] }] }]}>
                      <MarketMark market={name} large />
                    </View>
                  ))}
                </View>
              </Pressable>
              <View style={styles.shortcutRow}>
                {[
                  { label: '쿠팡 상품', icon: icons.rank, action: () => openRanking() },
                  { label: '상품 검색', icon: icons.search, action: () => setScreen('검색') },
                  { label: '찜한 상품', icon: icons.heart, action: () => setScreen('찜') },
                ].map(({ label, icon, action }) => (
                  <Pressable accessibilityRole="button" key={label} onPress={action} style={styles.shortcut}>
                    <Image source={icon} style={styles.shortcutIcon} />
                    <Text style={styles.shortcutLabel}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.sectionHeading}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>샘플 상품 둘러보기</Text>
                <Pressable accessibilityRole="button" onPress={() => openRanking()}><Text style={styles.muted}>전체보기 ›</Text></Pressable>
              </View>
              <View style={styles.featured}>
                {featured.map((product) => (
                  <Pressable key={product.id} accessibilityRole="button" onPress={() => openRanking(product.name)} style={styles.featureCard}>
                    <Image source={product.image} style={styles.featureImage} />
                    <Text numberOfLines={2} style={styles.shortcutLabel}>{product.name}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          {screen === '랭킹' && (
            <>
              <Text accessibilityRole="header" style={styles.screenTitle}>쿠팡 상품 비교</Text>
              {renderSearch()}
              <View style={styles.controls}>
                <Text style={styles.muted}>샘플 데이터 · 쿠팡 일반가 낮은 순</Text>
                {renderWow()}
              </View>
              {keyword.length > 0 && <Text style={styles.sectionTitle}>‘{keyword}’ 검색 결과</Text>}
              {ranked.length === 0 && <Text style={styles.empty}>검색에 맞는 샘플 상품이 없어요.</Text>}
              {ranked.map((product, index) => (
                <RankedProduct key={product.id} product={product} rank={index + 1} wow={wow} saved={saved.includes(product.id)} onSave={() => toggleSaved(product.id)} />
              ))}
            </>
          )}
          {screen === '검색' && (
            <>
              <Text accessibilityRole="header" style={styles.screenTitle}>검색</Text>
              {renderSearch()}
              <View style={styles.chipRow}>
                {['립밤', '텀블러', '이어폰'].map((item) => (
                  <Pressable accessibilityRole="button" key={item} onPress={() => openRanking(item)} style={styles.chip}><Text style={styles.chipLabel}>{item}</Text></Pressable>
                ))}
              </View>
            </>
          )}
          {screen === '찜' && (
            <>
              <Text accessibilityRole="header" style={styles.screenTitle}>찜한 상품</Text>
              <Text style={styles.muted}>샘플 데이터</Text>
              {saved.length === 0 && <Text style={styles.empty}>상품의 하트를 누르면 여기에 모아볼 수 있어요.</Text>}
              {sampleProducts.filter(({ id }) => saved.includes(id)).map((product) => (
                <RankedProduct key={product.id} product={product} wow={wow} saved onSave={() => toggleSaved(product.id)} />
              ))}
            </>
          )}
          {screen === '마이' && (
            <>
              <Text accessibilityRole="header" style={styles.screenTitle}>마이</Text>
              {renderWow()}
              <Text style={styles.muted}>체크하면 일반가와 샘플 와우 회원가를 함께 볼 수 있어요.</Text>
            </>
          )}
        </ScrollView>
        <View accessibilityRole="tablist" style={styles.navigation}>
          {navigation.map(({ name, icon }) => (
            <Pressable accessibilityRole="tab" accessibilityState={{ selected: screen === name }} key={name} onPress={() => setScreen(name)} style={styles.navItem}>
              <Image source={icon} style={[styles.navIcon, screen === name && styles.activeNavIcon]} />
              <Text style={[styles.navLabel, screen === name && styles.red]}>{name}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const bg = '#fbf8f5';
const ink = '#251a17';
const muted = '#665e5a';
const red = '#b7352b';
const line = '#ece2dc';
const paper = '#fffdfb';
const shadow = { boxShadow: '0 2px 6px #4c272115' };

const styles = StyleSheet.create({
  safe: { backgroundColor: '#f2ece7', flex: 1 },
  shell: { alignSelf: 'center', backgroundColor: bg, flex: 1, maxWidth: 520, width: '100%' },
  header: { alignItems: 'center', flexDirection: 'row', gap: 11, paddingHorizontal: 22, paddingVertical: 14 },
  brand: { color: red, fontSize: 32, fontWeight: '900', letterSpacing: -2.2 },
  tagline: { color: ink, fontSize: 14, fontWeight: '700' },
  headerHeart: { alignItems: 'center', marginLeft: 'auto', minHeight: 44, minWidth: 44, justifyContent: 'center' },
  content: { gap: 15, paddingHorizontal: 19, paddingBottom: 18 },
  intro: { paddingLeft: 7, paddingTop: 17, paddingBottom: 7 },
  eyebrow: { color: muted, fontSize: 19, fontWeight: '700', letterSpacing: -0.5 },
  heroTitle: { color: ink, fontSize: 40, fontWeight: '900', letterSpacing: -2.5, marginTop: 4 },
  underline: { backgroundColor: '#d77d51', borderRadius: 5, height: 4, marginLeft: 128, marginTop: 6, transform: [{ rotate: '-5deg' }], width: 80 },
  searchBar: { ...shadow, alignItems: 'center', backgroundColor: paper, borderColor: '#e5dbd4', borderRadius: 28, borderWidth: 1.5, flexDirection: 'row', gap: 7, minHeight: 51, paddingHorizontal: 12 },
  searchIcon: { tintColor: red, height: 24, width: 24 },
  input: { color: ink, flex: 1, fontSize: 14, minHeight: 44, minWidth: 0 },
  searchButton: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 4 },
  searchButtonLabel: { color: red, fontSize: 13, fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { ...shadow, alignItems: 'center', backgroundColor: paper, borderColor: line, borderRadius: 22, borderWidth: 1, justifyContent: 'center', minHeight: 41, paddingHorizontal: 11 },
  activeChip: { backgroundColor: red, borderColor: red },
  chipLabel: { color: ink, fontSize: 13, fontWeight: '800' },
  activeLabel: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  banner: { alignItems: 'center', backgroundColor: '#faebe6', borderRadius: 19, flexDirection: 'row', gap: 4, minHeight: 144, padding: 16 },
  bannerCopy: { flex: 1, gap: 7 },
  bannerTitle: { color: ink, fontSize: 23, fontWeight: '900', letterSpacing: -1, lineHeight: 29 },
  muted: { color: muted, fontSize: 13, lineHeight: 19 },
  marketStack: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: 112 },
  bannerTile: { ...shadow, backgroundColor: paper, borderRadius: 12, margin: 2, padding: 3 },
  mark: { backgroundColor: paper, borderRadius: 5, height: 22, width: 22 },
  largeMark: { borderRadius: 9, height: 43, width: 43 },
  coupangTile: { backgroundColor: '#ffffff', justifyContent: 'center', overflow: 'hidden' },
  coupangCrop: { overflow: 'hidden', width: '100%' },
  shortcutRow: { flexDirection: 'row', gap: 6 },
  shortcut: { ...shadow, alignItems: 'center', backgroundColor: paper, borderColor: line, borderRadius: 13, borderWidth: 1, flex: 1, gap: 3, justifyContent: 'center', minHeight: 65, padding: 3 },
  shortcutIcon: { tintColor: red, height: 25, width: 25 },
  shortcutLabel: { color: ink, fontSize: 11, fontWeight: '800', textAlign: 'center' },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 },
  sectionTitle: { color: ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.55 },
  featured: { flexDirection: 'row', gap: 8 },
  featureCard: { alignItems: 'center', backgroundColor: '#f3ede8', borderRadius: 12, flex: 1, gap: 4, minWidth: 0, padding: 6 },
  featureImage: { height: 70, resizeMode: 'contain', width: '100%' },
  screenTitle: { color: ink, fontSize: 29, fontWeight: '900', letterSpacing: -1 },
  controls: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'space-between' },
  wowToggle: { alignSelf: 'flex-start', backgroundColor: paper, borderColor: line, borderRadius: 18, borderWidth: 1, justifyContent: 'center', minHeight: 38, paddingHorizontal: 10 },
  result: { borderColor: line, borderTopWidth: 1, gap: 9, paddingTop: 11 },
  resultRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 8 },
  rank: { color: ink, fontSize: 25, fontWeight: '900', minWidth: 32, paddingTop: 5 },
  rankUnit: { fontSize: 11 },
  red: { color: red },
  resultImage: { backgroundColor: '#f4ede7', borderRadius: 11, height: 66, resizeMode: 'contain', width: 61 },
  resultInfo: { flex: 1, gap: 3, minWidth: 0 },
  productName: { color: ink, fontSize: 16, fontWeight: '900', letterSpacing: -0.4 },
  priceRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  resultPrice: { color: ink, fontSize: 19, fontWeight: '900', letterSpacing: -0.4 },
  priceTag: { backgroundColor: '#fae7e2', borderRadius: 10, color: red, fontSize: 10, fontWeight: '800', overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 3 },
  heartButton: { alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 33 },
  heart: { color: ink, fontSize: 28, lineHeight: 32 },
  offers: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  offer: { alignItems: 'center', backgroundColor: '#f5efea', borderRadius: 9, flexDirection: 'row', gap: 4, padding: 4 },
  offerPrice: { color: ink, fontSize: 12, fontWeight: '800' },
  wowPrice: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#fae7e2', borderRadius: 9, flexDirection: 'row', gap: 7, paddingHorizontal: 8, paddingVertical: 5 },
  empty: { color: muted, paddingVertical: 21, textAlign: 'center' },
  navigation: { backgroundColor: bg, borderColor: line, borderTopWidth: 1, flexDirection: 'row', paddingHorizontal: 13, paddingVertical: 6 },
  navItem: { alignItems: 'center', flex: 1, justifyContent: 'center', minHeight: 48 },
  navIcon: { tintColor: ink, height: 24, width: 24 },
  activeNavIcon: { tintColor: red },
  navLabel: { color: muted, fontSize: 11, fontWeight: '800' },
});
