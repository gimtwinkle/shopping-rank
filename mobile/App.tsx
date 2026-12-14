import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

const markets = [
  { name: '쿠팡', status: '상품 API 연결 준비 중', detail: '쿠팡 연결이 완료되면 상품을 확인할 수 있어요.' },
  { name: '네이버 쇼핑', status: '데이터 제공 경로 확인 중', detail: '네이버 쇼핑의 공식 제휴 경로를 확인하고 있어요.' },
  { name: 'G마켓', status: '데이터 제공 경로 확인 중', detail: 'G마켓의 키워드별 상품 데이터 제공 경로를 확인하고 있어요.' },
] as const;

export default function App() {
  const [input, setInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [marketIndex, setMarketIndex] = useState(0);
  const market = markets[marketIndex];
  const canSearch = input.trim().length > 0;

  function search() {
    if (canSearch) setKeyword(input.trim());
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>쇼핑랭크</Text>
        <View style={styles.hero}>
          <Text accessibilityRole="header" style={styles.title}>쇼핑몰 상품을{'\n'}한눈에 비교</Text>
          <Text style={styles.subtitle}>상품명을 입력해 쇼핑몰별 결과를 확인하세요.</Text>
          <View style={styles.searchRow}>
            <TextInput
              accessibilityLabel="상품 키워드"
              autoCorrect={false}
              maxLength={100}
              onChangeText={setInput}
              onSubmitEditing={search}
              placeholder="예: 무선 이어폰"
              placeholderTextColor="#56675f"
              returnKeyType="search"
              style={styles.input}
              value={input}
            />
            <Pressable accessibilityRole="button" disabled={!canSearch} onPress={search} style={[styles.searchButton, !canSearch && styles.disabled]}>
              <Text style={styles.buttonLabel}>검색</Text>
            </Pressable>
          </View>
        </View>

        <Text accessibilityRole="header" style={styles.heading}>
          {keyword ? `‘${keyword}’ 검색 결과` : '쇼핑몰별 검색 결과'}
        </Text>
        <View style={styles.panel}>
          <View accessibilityRole="tablist" style={styles.tabs}>
            {markets.map(({ name }, index) => (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: index === marketIndex }}
                key={name}
                onPress={() => setMarketIndex(index)}
                style={[styles.tab, index === marketIndex && styles.selectedTab]}
              >
                <Text style={styles.tabLabel}>{name}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.status}>
            <Text style={styles.statusTitle}>{market.status}</Text>
            <Text style={styles.statusDetail}>{market.detail}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: '#f5f6f3', flex: 1 },
  content: { alignSelf: 'center', maxWidth: 480, padding: 20, paddingBottom: 40, width: '100%' },
  brand: { color: '#174a3a', fontSize: 20, fontWeight: '800', marginBottom: 20 },
  hero: { backgroundColor: '#163b30', borderRadius: 24, padding: 22 },
  title: { color: '#ffffff', fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: '#d7e8e0', fontSize: 14, lineHeight: 21, marginTop: 12 },
  searchRow: { alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 12, flexDirection: 'row', marginTop: 22, padding: 5 },
  input: { color: '#182d26', flex: 1, fontSize: 15, minHeight: 44, paddingHorizontal: 9 },
  searchButton: { alignItems: 'center', backgroundColor: '#d6edab', borderRadius: 8, justifyContent: 'center', minHeight: 44, paddingHorizontal: 14 },
  disabled: { backgroundColor: '#e7eedc' },
  buttonLabel: { color: '#182d26', fontWeight: '700' },
  heading: { color: '#182d26', fontSize: 19, fontWeight: '800', marginBottom: 12, marginTop: 26 },
  panel: { backgroundColor: '#ffffff', borderColor: '#dce3da', borderRadius: 16, borderWidth: 1, padding: 12 },
  tabs: { backgroundColor: '#eef1ea', borderRadius: 10, flexDirection: 'row', gap: 4, padding: 4 },
  tab: { alignItems: 'center', borderRadius: 8, flex: 1, justifyContent: 'center', minHeight: 44, padding: 4 },
  selectedTab: { backgroundColor: '#ffffff' },
  tabLabel: { color: '#182d26', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  status: { gap: 8, paddingHorizontal: 10, paddingVertical: 36 },
  statusTitle: { color: '#182d26', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  statusDetail: { color: '#52645a', fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
