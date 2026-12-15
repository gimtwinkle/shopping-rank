import { searchCoupangProducts } from '../lib/server/providers/coupang.mts';

try {
  const result = await searchCoupangProducts(process.argv[2] ?? '');
  console.log(JSON.stringify({
    httpStatus: result.status,
    productCount: result.rawProductCount,
    usableProductCount: result.products.length,
    fields: result.fields,
  }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
