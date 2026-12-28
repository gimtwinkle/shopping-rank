import { StatusBar } from 'expo-status-bar';
import LottieView from 'lottie-react-native';
import { useEffect, useState } from 'react';
import { Image, Keyboard, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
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
  '네이버 스토어': require('./assets/market-naverplus.jpg'),
  'G마켓': require('./assets/market-gmarket.png'),
};

function MarketMark({ market, large = false }: { market: Market; large?: boolean }) {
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

function lowestPrice(product: SampleProduct) {
  return Math.min(product.naverPrice, product.gmarketPrice);
}

function RankedProduct({ product, rank, saved, onSave }: {
  product: SampleProduct;
  rank?: number;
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
            <Text style={styles.resultPrice}>{won(lowestPrice(product))}</Text>
            <Text style={styles.priceTag}>샘플 최저가</Text>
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
          <Text style={styles.offerPrice}>{won(product.naverPrice)}</Text>
        </View>
        <View style={styles.offer}>
          <MarketMark market="G마켓" />
          <Text style={styles.offerPrice}>G마켓</Text>
          <Text style={styles.offerPrice}>{won(product.gmarketPrice)}</Text>
        </View>
      </View>
    </View>
  );
}

export default function App() {
  const [launching, setLaunching] = useState(true);
  const window = useWindowDimensions();
  // The measured view is exact where the window size leaves out system bars.
  const [launchSize, setLaunchSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setLaunching(false), 1500);
    return () => clearTimeout(timer);
  }, []);
  const [screen, setScreen] = useState<Screen>('홈');
  const [input, setInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const featured = sampleProducts.slice(0, 3);
  const matches = keyword ? searchSampleProducts(keyword) : sampleProducts;
  const ranked = [...matches].sort((a, b) => lowestPrice(a) - lowestPrice(b)).slice(0, 10);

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
        <Pressable accessibilityRole="button" accessibilityLabel="검색" onPress={() => openRanking(input.trim())} style={styles.searchButton}>
          <Image source={icons.search} style={styles.searchIcon} />
        </Pressable>
        <TextInput
          accessibilityLabel="상품 키워드" placeholder="사고 싶은 물건을 검색해 보세요"
          placeholderTextColor="#858585" value={input} onChangeText={setInput}
          maxLength={100} returnKeyType="search" onSubmitEditing={() => openRanking(input.trim())}
          style={styles.input}
        />

      </View>
    );
  }

  if (launching) {
    // Fill the screen and crop the overflow, keeping the rabbit and the name in view.
    const { width, height } = launchSize ?? window;
    const scale = Math.max(width / 852, height / 1846);
    const image = { width: 852 * scale, height: 1846 * scale };
    return (
      <View accessible accessibilityLabel="피카바이" style={styles.launch} onLayout={({ nativeEvent }) => setLaunchSize(nativeEvent.layout)}>
        <StatusBar style="light" />
        <LottieView
          source={require('./assets/splash.json')}
          autoPlay
          loop
          style={{
            ...image,
            position: 'absolute',
            left: (width - image.width) / 2,
            top: (height - image.height) * (width / height < 2 / 3 ? 0.65 : 0.27),
          }}
          onAnimationFailure={() => setLaunching(false)}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.shell}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="홈" onPress={() => setScreen('홈')}>
            <Image source={require('./assets/logo.png')} style={styles.brand} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="찜한 상품 보기" onPress={() => setScreen('찜')} style={styles.headerHeart}>
            <Text style={styles.heart}>{saved.length > 0 ? '♥' : '♡'}</Text>
          </Pressable>
        </View>
        <ScrollView key={screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {screen === '홈' && (
            <>
              <View style={styles.intro}>
                <Text style={styles.eyebrow}>사기전에 살짝!</Text>
                <Text accessibilityRole="header" style={[styles.heroTitle, { fontSize: Math.min(window.width * .065, 32) }]}>
                  나만의 <Text style={styles.titleUnderline}>소비참고서</Text>
                </Text>
                <View style={styles.stores}>
                  <Text style={styles.storeTag}>네이버</Text>
                  <Text style={[styles.storeTag, styles.greenTag]}>G마켓</Text>
                  <Text style={styles.sampleNote}>샘플 상품 가격을 비교해드려요.</Text>
                </View>
                <View style={styles.peek}>
                  <Image source={require('./assets/bunny.png')} style={styles.bunny} />
                </View>
              </View>
              {renderSearch()}
              <Text style={[styles.sectionTitle, { marginTop: 20, textAlign: 'left' }]}>추천 검색어 🔥</Text>
              <View style={styles.keywords}>
                {['립밤', '텀블러', '이어폰', '물병', '보습', '무선', '보온', '틴트'].map(term => (
                  <Pressable key={term} accessibilityRole="button" onPress={() => openRanking(term)} style={styles.keyword}>
                    <Text style={styles.chipLabel}>{term}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable accessibilityRole="button" onPress={() => openRanking()} style={styles.banner}>
                <View style={styles.bannerCopy}>
                  <Text style={styles.sectionTitle}>피카바이 사용법</Text>
                  <Text style={styles.sampleNote}>상품을 검색하고, 샘플 순위와{'\n'}가격을 비교해 보세요.</Text>
                </View>
                <Image source={require('./assets/icon.png')} style={styles.guideIcon} />
                <Text style={styles.sectionTitle}>›</Text>
              </Pressable>
              <View style={styles.shortcutRow}>
                {[
                  { label: '가격 비교', icon: icons.rank, action: () => openRanking() },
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
              <Text accessibilityRole="header" style={styles.screenTitle}>네이버 · G마켓 가격 비교</Text>
              {renderSearch()}
              <View style={styles.controls}>
                <Text style={styles.muted}>샘플 최저가 낮은 순</Text>
              </View>
              {keyword.length > 0 && <Text style={styles.sectionTitle}>‘{keyword}’ 검색 결과</Text>}
              {ranked.length === 0 && <Text style={styles.empty}>검색에 맞는 샘플 상품이 없어요.</Text>}
              {ranked.map((product, index) => (
                <RankedProduct key={product.id} product={product} rank={index + 1} saved={saved.includes(product.id)} onSave={() => toggleSaved(product.id)} />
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
                <RankedProduct key={product.id} product={product} saved onSave={() => toggleSaved(product.id)} />
              ))}
            </>
          )}
          {screen === '마이' && (
            <>
              <Text accessibilityRole="header" style={styles.screenTitle}>마이</Text>
              <Text style={styles.muted}>찜한 상품 {saved.length}개 · 네이버와 G마켓의 샘플 가격을 비교해요.</Text>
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

const bg = '#FFFFFF';
const ink = '#252525';
const muted = '#858585';
const red = '#E96555';
const line = '#EAE8E6';
const paper = '#FFFFFF';
const shadow = { boxShadow: '0 2px 6px #4c272115' };

const styles = StyleSheet.create({
  launch: { flex: 1, backgroundColor: '#FC647E', overflow: 'hidden' },
  safe: { backgroundColor: '#FFFFFF', flex: 1 },
  shell: { alignSelf: 'center', backgroundColor: bg, flex: 1, maxWidth: 520, width: '100%' },
  header: { alignItems: 'center', flexDirection: 'row', gap: 11, paddingHorizontal: 22, paddingVertical: 14 },
  brand: { width: 180, height: 60, resizeMode: 'contain' },
  headerHeart: { alignItems: 'center', marginLeft: 'auto', minHeight: 44, minWidth: 44, justifyContent: 'center' },
  content: { gap: 15, paddingHorizontal: 19, paddingBottom: 18 },
  intro: { paddingHorizontal: 6, paddingTop: 18, paddingBottom: 37 },
  eyebrow: { color: ink, fontSize: 15, letterSpacing: -.5 },
  heroTitle: { color: ink, fontWeight: '900', letterSpacing: -1, marginBottom: 10 },
  titleUnderline: { textDecorationLine: 'underline', textDecorationColor: '#FFE9E6' },
  stores: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  storeTag: { fontWeight: '800', color: '#c9372c', backgroundColor: '#ffe9e6', borderRadius: 16, overflow: 'hidden', paddingVertical: 5, paddingHorizontal: 9, fontSize: 12 },
  greenTag: { color: '#123e32', backgroundColor: '#d6f2e8' },
  sampleNote: { color: ink, fontSize: 13, lineHeight: 21, letterSpacing: -.5 },
  peek: { position: 'absolute', right: 4, bottom: -16, width: 86, height: 44, overflow: 'hidden' },
  bunny: { width: 86, height: 86, marginTop: -14 },
  keywords: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  keyword: { backgroundColor: '#F6F5F3', borderRadius: 22, alignItems: 'center', justifyContent: 'center', minHeight: 38, paddingHorizontal: 14 },
  guideIcon: { width: '21%', aspectRatio: 1, borderRadius: 14 },
  searchBar: { ...shadow, alignItems: 'center', backgroundColor: paper, borderColor: red, borderRadius: 28, borderWidth: 1.5, flexDirection: 'row', gap: 7, minHeight: 51, paddingHorizontal: 12 },
  searchIcon: { tintColor: red, height: 24, width: 24 },
  input: { color: ink, flex: 1, fontSize: 14, minHeight: 44, minWidth: 0 },
  searchButton: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { ...shadow, alignItems: 'center', backgroundColor: paper, borderColor: line, borderRadius: 22, borderWidth: 1, justifyContent: 'center', minHeight: 41, paddingHorizontal: 11 },
  activeChip: { backgroundColor: red, borderColor: red },
  chipLabel: { color: ink, fontSize: 13, fontWeight: '800' },
  activeLabel: { color: '#ffffff', fontSize: 13, fontWeight: '800' },
  banner: { alignItems: 'center', backgroundColor: '#FFF3F1', borderRadius: 19, flexDirection: 'row', gap: 12, minHeight: 114, padding: 18, marginTop: 22 },
  bannerCopy: { flex: 1, gap: 7 },
  muted: { color: muted, fontSize: 13, lineHeight: 19 },
  mark: { backgroundColor: paper, borderRadius: 5, height: 22, width: 22 },
  largeMark: { borderRadius: 9, height: 43, width: 43 },
  shortcutRow: { flexDirection: 'row', gap: 6 },
  shortcut: { ...shadow, alignItems: 'center', backgroundColor: paper, borderColor: line, borderRadius: 13, borderWidth: 1, flex: 1, gap: 3, justifyContent: 'center', minHeight: 65, padding: 3 },
  shortcutIcon: { tintColor: red, height: 25, width: 25 },
  shortcutLabel: { color: ink, fontSize: 11, fontWeight: '800', textAlign: 'center' },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 },
  sectionTitle: { color: ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.55 },
  featured: { flexDirection: 'row', gap: 8 },
  featureCard: { alignItems: 'center', backgroundColor: '#F6F5F3', borderRadius: 12, flex: 1, gap: 4, minWidth: 0, padding: 6 },
  featureImage: { height: 70, resizeMode: 'contain', width: '100%' },
  screenTitle: { color: ink, fontSize: 29, fontWeight: '900', letterSpacing: -1 },
  controls: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'space-between' },
  result: { borderColor: line, borderTopWidth: 1, gap: 9, paddingTop: 11 },
  resultRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 8 },
  rank: { color: ink, fontSize: 25, fontWeight: '900', minWidth: 32, paddingTop: 5 },
  rankUnit: { fontSize: 11 },
  red: { color: red },
  resultImage: { backgroundColor: '#F6F5F3', borderRadius: 11, height: 66, resizeMode: 'contain', width: 61 },
  resultInfo: { flex: 1, gap: 3, minWidth: 0 },
  productName: { color: ink, fontSize: 16, fontWeight: '900', letterSpacing: -0.4 },
  priceRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  resultPrice: { color: ink, fontSize: 19, fontWeight: '900', letterSpacing: -0.4 },
  priceTag: { backgroundColor: '#FFF1EB', borderRadius: 10, color: red, fontSize: 10, fontWeight: '800', overflow: 'hidden', paddingHorizontal: 6, paddingVertical: 3 },
  heartButton: { alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 33 },
  heart: { color: ink, fontSize: 28, lineHeight: 32 },
  offers: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  offer: { alignItems: 'center', backgroundColor: '#F6F5F3', borderRadius: 9, flexDirection: 'row', gap: 4, padding: 4 },
  offerPrice: { color: ink, fontSize: 12, fontWeight: '800' },
  empty: { color: muted, paddingVertical: 21, textAlign: 'center' },
  navigation: { backgroundColor: bg, borderColor: line, borderTopWidth: 1, flexDirection: 'row', paddingHorizontal: 13, paddingVertical: 6 },
  navItem: { alignItems: 'center', flex: 1, justifyContent: 'center', minHeight: 48 },
  navIcon: { tintColor: ink, height: 24, width: 24 },
  activeNavIcon: { tintColor: red },
  navLabel: { color: muted, fontSize: 11, fontWeight: '800' },
});
