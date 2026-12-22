import { Icon } from "./icons";
import type { Product } from "./types";

export const menuPhotoOptions: [string,string][] = [
  ["espresso","Espresso"],["americano","Americano"],["cappuccino","Cappuccino"],
  ["latte","Café Latte"],["iced-latte","Iced Latte"],["mocha","Caffè Mocha"],
  ["matcha","Matcha"],["chocolate","Iced Chocolate"],["croissant","Croissant"],["brownie","Brownie"],
];
export function ProductPhoto({ product }: { product: Product }) {
  const photo=menuPhotoOptions.some(([id])=>id===product.photo)?product.photo:"";
  return photo
    ? <img className="menuphoto" src={"/menu/"+photo+".jpg"} alt={product.name} loading="lazy" />
    : <div className="menuphoto photofallback"><Icon name="coffee" /></div>;
}
