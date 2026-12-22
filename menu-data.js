export const menuPhotos = ['espresso','americano','cappuccino','latte','iced-latte','mocha','matcha','chocolate','croissant','brownie'];
export const coffeeMenu = [
  ['Espresso','Kopi panas','espresso',4000,15000,35,5],
  ['Americano','Kopi panas','americano',5000,20000,28,5],
  ['Cappuccino','Kopi panas','cappuccino',8000,28000,18,5],
  ['Café Latte','Kopi panas','latte',8500,30000,20,5],
  ['Iced Latte','Kopi dingin','iced-latte',9500,32000,12,5],
  ['Caffè Mocha','Kopi panas','mocha',11000,35000,4,5],
  ['Iced Matcha Latte','Non-kopi','matcha',12000,35000,15,5],
  ['Iced Chocolate','Non-kopi','chocolate',10000,30000,10,4],
  ['Croissant','Pastry','croissant',11000,25000,8,3],
  ['Chocolate Brownie','Pastry','brownie',9000,23000,2,4],
];
export function seedCoffeeMenu(store) {
  for (const [name,category,photo,buy,sell,stock,min] of coffeeMenu)
    store.product({name,category,photo,buy,sell,stock,min,unit:'pcs',sku:'CF-'+photo.toUpperCase()});
}
