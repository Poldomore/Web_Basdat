export const collectionTitles = { Men: 'Men’s Sneakers', Women: 'Women’s Sneakers', Kids: 'Kids’ Sneakers' }

export function isAudienceCollection(tab) {
  return Object.hasOwn(collectionTitles, tab)
}

export function belongsToCollection(product, tab) {
  return product.audience === tab || (product.audience === 'Unisex' && (tab === 'Men' || tab === 'Women'))
}

export const shopProducts = [
  { brand: 'Nike', model: 'Air Jordan 1 Retro High OG', audience: 'Men', cat: 'Lifestyle', price: 180, rating: 4.8, reviews: 320, img: '/assets/shoes/cutouts/Nike_Panda.webp' },
  { brand: 'New Balance', model: '9060 "Sea Salt"', audience: 'Women', cat: 'Lifestyle', price: 150, rating: 4.6, reviews: 214, img: '/assets/shoes/cutouts/Nb_530.webp' },
  { brand: 'adidas', model: 'Campus 00s', audience: 'Unisex', cat: 'Lifestyle', price: 110, rating: 4.5, reviews: 189, img: '/assets/shoes/cutouts/Adidas_Samba_white.webp' },
  { brand: 'Puma', model: 'Suede XL', audience: 'Unisex', cat: 'Lifestyle', price: 90, rating: 4.4, reviews: 120, img: '/assets/shoes/cutouts/Puma_Suede.webp' },
  { brand: 'Converse', model: 'Chuck 70', audience: 'Unisex', cat: 'Lifestyle', price: 95, rating: 4.7, reviews: 312, img: '/assets/shoes/cutouts/Converse_Classic.webp' },
  { brand: 'Vans', model: 'Old Skool', audience: 'Men', cat: 'Lifestyle', price: 75, rating: 4.6, reviews: 276, img: '/assets/shoes/cutouts/Vans_Laceup.webp' },
  { brand: 'ASICS', model: 'GEL-Kayano 14', audience: 'Men', cat: 'Running', price: 160, rating: 4.8, reviews: 421, img: '/assets/shoes/cutouts/Asics_Y2k.webp' },
  { brand: 'Reebok', model: 'Club C 85', audience: 'Unisex', cat: 'Lifestyle', price: 80, rating: 4.4, reviews: 98, img: '/assets/shoes/cutouts/Reebok_C85.webp' },
  { brand: 'Nike', model: 'Air Max 97', audience: 'Women', cat: 'Lifestyle', price: 170, rating: 4.7, reviews: 230, img: '/assets/shoes/cutouts/Nike_Sabrina2.webp' },
  { brand: 'adidas', model: 'Ultraboost 1.0', audience: 'Men', cat: 'Running', price: 190, rating: 4.6, reviews: 187, img: '/assets/shoes/cutouts/Adidas_Ultraboost.webp' },
  { brand: 'Puma', model: 'RS-X', audience: 'Men', cat: 'Lifestyle', price: 120, rating: 4.5, reviews: 143, img: '/assets/shoes/cutouts/Puma_Trainer.webp' },
  { brand: 'New Balance', model: '2002R', audience: 'Unisex', cat: 'Lifestyle', price: 140, rating: 4.6, reviews: 201, img: '/assets/shoes/cutouts/NB_200R.webp' },
  { brand: 'Nike', model: 'Dunk Low', audience: 'Unisex', cat: 'Lifestyle', price: 120, rating: 4.6, reviews: 389, img: '/assets/shoes/cutouts/Nike_AirForce1.webp' },
  { brand: 'ASICS', model: 'Gel-NYC', audience: 'Women', cat: 'Lifestyle', price: 150, rating: 4.5, reviews: 176, img: '/assets/shoes/cutouts/Asics_Reige.webp' },
  { brand: 'adidas', model: 'Adilette Comfort', audience: 'Unisex', cat: 'Slides & Sandals', price: 45, rating: 4.4, reviews: 95, img: '/assets/shoes/cutouts/Adidas_Chunky.webp' },
  { brand: 'Timberland', model: '6 Inch Premium Boot', audience: 'Men', cat: 'Boots', price: 200, rating: 4.7, reviews: 121, img: '/assets/shoes/cutouts/Vans_Timberland.webp' },
  { brand: 'Puma', model: 'Sport Mesh', audience: 'Men', cat: 'Lifestyle', price: 105, reviews: 0, img: '/assets/shoes/cutouts/Puma_Sport.webp' },
  { brand: 'adidas', model: 'Samba OG “Cream”', audience: 'Women', cat: 'Lifestyle', price: 100, reviews: 0, img: '/assets/shoes/cutouts/samba-cream.webp' },
  { brand: 'Last Surprise', model: 'Junior Court', audience: 'Kids', cat: 'Lifestyle', price: 55, reviews: 0, img: '/assets/shoes/cutouts/junior-court.webp' },
  { brand: 'Last Surprise', model: 'Junior Runner', audience: 'Kids', cat: 'Running', price: 65, reviews: 0, img: '/assets/shoes/cutouts/junior-runner.webp' },
  { brand: 'Last Surprise', model: 'Junior Skate', audience: 'Kids', cat: 'Skate', price: 60, reviews: 0, img: '/assets/shoes/cutouts/junior-skate.webp' },
]
