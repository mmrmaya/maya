/**
 * Dolap & Evcil Hayvan Mağazası Kataloğu:
 * - Saç modelleri tamamen sade ve aksesuarsızdır.
 * - Aksesuarlar (bere, fiyonk, gözlük, taç...) tamamen ayrı bir üst katmandır.
 * - Özel parçalar görev/blok/alışkanlık/kültür ile kazanılan Mim Coin (🪙) ile açılır.
 */

export interface WardrobeOption {
  id: string;
  label: string;
  color?: string;
  accent?: string;
  price?: number; // >0 ise Mim Coin ile satın alınır
  garmentType?: string;
}

export const DRESSES: WardrobeOption[] = [
  { id: 'none', label: 'Elbise Yok (Üst + Alt Giy)', color: '#FFFFFF', garmentType: 'none' },
  { id: 'princess_ruffle', label: 'Pembe Fırfırlı Elbise', color: '#F5A9C4', accent: '#FFFFFF', garmentType: 'ruffle_dress' },
  { id: 'college_dress', label: 'Yakalı Kolej Elbise', color: '#8E78AD', accent: '#FFFFFF', garmentType: 'college_dress' },
  { id: 'floral_summer', label: 'Çiçekli Yazlık Elbise', color: '#F9E2A0', accent: '#F5A9C4', garmentType: 'floral_dress', price: 45 },
  { id: 'mint_sundress', label: 'Nane Bahar Elbisesi', color: '#B8E2C8', accent: '#FFF6F9', garmentType: 'ruffle_dress', price: 45 },
  { id: 'gingham_picnic', label: 'Pötikare Piknik Elbisesi', color: '#AFD4F0', accent: '#FFFFFF', garmentType: 'gingham_dress', price: 55 },
  { id: 'velvet_night', label: 'Böğürtlen Gece Elbisesi', color: '#A55B84', accent: '#F9E2A0', garmentType: 'starry_dress', price: 70 },
  { id: 'starry_fairy', label: 'Yıldızlı Masal Elbisesi', color: '#C9B6E8', accent: '#F9E2A0', garmentType: 'starry_dress', price: 80 },
];

export const FLOOR_PETS: WardrobeOption[] = [
  { id: 'sarman', label: 'Sarman Kedi', color: '#F9C48E', accent: '#D98948' },
  { id: 'siyam', label: 'Siyam Kedisi (Mavi Göz)', color: '#FAF3E9', accent: '#6B4D44', price: 40 },
  { id: 'tekir', label: 'Tekir Kedi (Gümüş)', color: '#C8CDD6', accent: '#757E8F', price: 40 },
  { id: 'scottish', label: 'Scottish Fold (Kıvrık Kulak)', color: '#DCD5E6', accent: '#BFB3CF', price: 60 },
  { id: 'van', label: 'Van / Beyaz İran Kedisi', color: '#FFFDF9', accent: '#5BBBF5', price: 70 },
  { id: 'golden', label: 'Golden Retriever Yavrusu', color: '#F6D399', accent: '#E2B46E', price: 80 },
  { id: 'siyah_beyaz_kopek', label: 'Siyah-Beyaz Köpek', color: '#F8F6F4', accent: '#3B3442', price: 75 },
  { id: 'kurt_kopegi', label: 'Kurt Köpeği (Husky)', color: '#B8C2CE', accent: '#5C6675', price: 85 },
  { id: 'koala', label: 'Koala', color: '#B4BAC4', accent: '#E9ECF0', price: 90 },
  { id: 'panda', label: 'Panda', color: '#FFFFFF', accent: '#342C3B', price: 95 },
  { id: 'sincap', label: 'Sincap', color: '#D4834E', accent: '#F7DFC4', price: 70 },
  { id: 'tilki', label: 'Tilki', color: '#EA8648', accent: '#FFF7EE', price: 85 },
  { id: 'geyik', label: 'Yavru Geyik', color: '#D9A77A', accent: '#FFF4E6', price: 90 },
  { id: 'kuzu', label: 'Kuzu', color: '#FFFBF2', accent: '#F4D5C6', price: 75 },
  { id: 'keci', label: 'Keçi', color: '#F3EAD8', accent: '#B89B7A', price: 75 },
  { id: 'none', label: 'Halı Boş Kalsın', color: '#FFFFFF' },
];

export const BIRD_PETS: WardrobeOption[] = [
  { id: 'none', label: 'Kuş Tüneği Kapalı', color: '#FFFFFF' },
  { id: 'budgie_blue', label: 'Mavi Muhabbet Kuşu', color: '#AFD4F0', price: 50 },
  { id: 'budgie_mint', label: 'Nane Muhabbet Kuşu', color: '#B8E2C8', price: 50 },
  { id: 'parrot_sun', label: 'Mini Sultan Papağanı', color: '#F9E2A0', accent: '#F5A9C4', price: 80 },
];

export const AQUARIUM_PETS: WardrobeOption[] = [
  { id: 'clownfish', label: 'Palyaço Balığı', color: '#FF934F', price: 45 },
  { id: 'angelfish', label: 'Melek Balığı', color: '#AFD4F0', price: 55 },
  { id: 'caretta', label: 'Caretta Caretta Yavrusu', color: '#9BD9AD', price: 85 },
];

export const SKIN_TONES: WardrobeOption[] = [
  { id: 'peach', label: 'Açık şeftali', color: '#FFE5D4', accent: '#F4C9B3' },
  { id: 'ivory', label: 'Porselen', color: '#FFF0E6', accent: '#F4D5C6' },
  { id: 'warm', label: 'Sıcak buğday', color: '#F5CBA7', accent: '#E0AC84' },
  { id: 'tan', label: 'Bal bronz', color: '#D9A077', accent: '#BD8158' },
  { id: 'cocoa', label: 'Kakao', color: '#A5694F', accent: '#874F38' },
];

export const HAIR_STYLES: WardrobeOption[] = [
  { id: 'long_wave', label: 'Uzun dalgalı' },
  { id: 'shoulder', label: 'Omuz hizası' },
  { id: 'bob', label: 'Küt kesim' },
  { id: 'twin_buns', label: 'Çift topuz & kuyruk' },
  { id: 'pigtails', label: 'İki yan örgü' },
  { id: 'bun', label: 'Tek topuz', price: 30 },
  { id: 'ponytail', label: 'Yüksek at kuyruğu', price: 35 },
  { id: 'short_pixie', label: 'Kısa kâküllü', price: 35 },
  { id: 'half_up', label: 'Yarı toplu dalgalı', price: 45 },
  { id: 'fluffy_curl', label: 'Kabarık kıvırcık (Uzun dalga)' },
];

export const HAIR_COLORS: WardrobeOption[] = [
  { id: 'chestnut', label: 'Kestane', color: '#7B4B3A', accent: '#A66D56' },
  { id: 'plum_purple', label: 'Erik Moru (Koyu Mürdüm)', color: '#5E2F63', accent: '#965AA0' },
  { id: 'midnight', label: 'Gece siyahı', color: '#382C42', accent: '#5D4C6B' },
  { id: 'honey', label: 'Bal sarısı', color: '#E3B469', accent: '#F6D99E' },
  { id: 'caramel', label: 'Karamel', color: '#B97848', accent: '#DB9E6E' },
  { id: 'strawberry', label: 'Çilek pembe', color: '#F09BB8', accent: '#FAD0DF', price: 30 },
  { id: 'lavender', label: 'Lavanta', color: '#9D83D4', accent: '#C6B3EE', price: 30 },
  { id: 'berry', label: 'Böğürtlen', color: '#B46089', accent: '#D88AB0', price: 35 },
  { id: 'silver', label: 'Gümüş gri', color: '#C5C8D4', accent: '#E6E8F0', price: 40 },
  { id: 'copper', label: 'Bakır kızıl', color: '#C96543', accent: '#E88E6E', price: 40 },
  { id: 'espresso', label: 'Koyu çikolata', color: '#4E3129', accent: '#754D42', price: 25 },
];

export const FACE_STYLES: WardrobeOption[] = [
  { id: 'happy', label: 'Neşeli gülüş' },
  { id: 'sparkle', label: 'Parlak gözler' },
  { id: 'cat_smile', label: 'Kedi gülüşü :3' },
  { id: 'blush', label: 'Utangaç pembe' },
  { id: 'wink', label: 'Göz kırpan', price: 25 },
  { id: 'curious', label: 'Meraklı ajan', price: 25 },
];

export const ACCESSORIES: WardrobeOption[] = [
  { id: 'none', label: 'Aksesuarsız (Şapkasız)', color: '#FFFFFF' },
  { id: 'blue_beret', label: 'Bebek mavisi bere', color: '#AFD4F0' },
  { id: 'magnifier', label: 'Boyunda büyüteç', color: '#F9E2A0' },
  { id: 'pink_bow', label: 'Büyük pembe kurdele', color: '#FF45A1' },
  { id: 'bow_and_glasses', label: 'Büyük kurdele + Gözlük', color: '#FF45A1' },
  { id: 'glasses', label: 'Yuvarlak gözlük', color: '#4B3A55' },
  { id: 'star_clip', label: 'Yıldız tokalar', color: '#F9E2A0', price: 25 },
  { id: 'headphones', label: 'Pastel kulaklık', color: '#C9B6E8', price: 35 },
  { id: 'cat_ears', label: 'Kedi kulağı tacı', color: '#F5A9C4', price: 45 },
  { id: 'scarf', label: 'Nane atkı', color: '#B8E2C8', price: 30 },
  { id: 'flower_crown', label: 'Çiçek tacı', color: '#F9C6A8', price: 50 },
  { id: 'princess_crown', label: 'Mini prenses tacı', color: '#F9E2A0', price: 70 },
  { id: 'pastel_cap', label: 'Pembe şapka', color: '#F5A9C4', price: 40 },
];

export const TOPS: WardrobeOption[] = [
  { id: 'detective_cape', label: 'Lila dedektif pelerini', color: '#C9B6E8', accent: '#F5A9C4', garmentType: 'cape' },
  { id: 'lilac_cozy_cardigan', label: 'Lila cepli hırka', color: '#CFA6F2', accent: '#F585B8', garmentType: 'cozy_cardigan' },
  { id: 'knit_sweater_pink', label: 'Pembe örgü kazak', color: '#F5A9C4', accent: '#FCE4EE', garmentType: 'sweater' },
  { id: 'turtleneck_cream', label: 'Krem boğazlı kazak', color: '#F7EBD9', accent: '#E5D0B5', garmentType: 'turtleneck' },
  { id: 'classic_shirt_white', label: 'Düğmeli klasik gömlek', color: '#FFFFFF', accent: '#AFD4F0', garmentType: 'shirt' },
  { id: 'tie_shirt_blue', label: 'Kurdeleli mavi gömlek', color: '#CFE7FA', accent: '#F5A9C4', garmentType: 'tie_shirt' },
  { id: 'mint_cardigan', label: 'Nane kalpli hırka', color: '#B8E2C8', accent: '#F5A9C4', garmentType: 'cardigan' },
  { id: 'sky_hoodie', label: 'Mavi kapüşonlu (Hoodie)', color: '#AFD4F0', accent: '#FFFFFF', garmentType: 'hoodie' },
  { id: 'butter_blouse', label: 'Sarı fırfırlı bluz', color: '#F9E2A0', accent: '#FFFFFF', garmentType: 'blouse', price: 30 },
  { id: 'sailor_top', label: 'Denizci yaka gömlek', color: '#FFFFFF', accent: '#6FA8DC', garmentType: 'sailor', price: 35 },
  { id: 'cozy_pajama', label: 'Yıldızlı pijama üstü', color: '#DFC7F2', accent: '#F9E2A0', garmentType: 'pajama', price: 45 },
  { id: 'berry_vest', label: 'Böğürtlen örgü yelek', color: '#D69AC0', accent: '#FFFFFF', garmentType: 'vest', price: 50 },
  { id: 'star_trench', label: 'Klasik trençkot', color: '#E8D5B7', accent: '#C99B6B', garmentType: 'trench', price: 65 },
];

export const BOTTOMS: WardrobeOption[] = [
  { id: 'pleated_skirt', label: 'Pileli mini etek', color: '#6E5A7E', garmentType: 'pleated_skirt' },
  { id: 'mom_jeans', label: 'Bebek mavisi kot pantolon', color: '#7EAED9', accent: '#C4E0FA', garmentType: 'pants' },
  { id: 'palazzo_cream', label: 'Krem bol pantolon', color: '#F2E5D3', accent: '#D8C3A5', garmentType: 'wide_pants' },
  { id: 'plaid_skirt', label: 'Ekose kolej etek', color: '#B46E94', accent: '#F9E2A0', garmentType: 'plaid_skirt' },
  { id: 'maxi_skirt_lilac', label: 'Uzun katlı lila etek', color: '#C9B6E8', accent: '#EFE8FA', garmentType: 'maxi_skirt', price: 35 },
  { id: 'tulle_skirt_pink', label: 'Pembe tül prenses etek', color: '#F5A9C4', accent: '#FCE4EE', garmentType: 'maxi_skirt', price: 40 },
  { id: 'cargo_mint', label: 'Nane kargo pantolon', color: '#9ACFB0', accent: '#6CA685', garmentType: 'pants', price: 35 },
  { id: 'cream_shorts', label: 'Krem şort', color: '#F4E6D2', accent: '#D9C3A3', garmentType: 'shorts' },
  { id: 'denim_overalls', label: 'Kot salopet tulum', color: '#86B2DB', accent: '#F9E2A0', garmentType: 'overalls', price: 55 },
  { id: 'cozy_pajama_pants', label: 'Pembe bol pijama pantolonu', color: '#FF9FD0', accent: '#FFFFFF', garmentType: 'wide_pants' },
];

export const SHOES: WardrobeOption[] = [
  { id: 'brown_boots', label: 'Bağcıklı bot', color: '#7B4B3A' },
  { id: 'bunny_slippers', label: 'Tavşan puf terlik', color: '#FFF5FA' },
  { id: 'pink_maryjanes', label: 'Pembe babet', color: '#F5A9C4' },
  { id: 'white_sneakers', label: 'Beyaz spor', color: '#FFFFFF' },
  { id: 'lilac_loafers', label: 'Lila makosen', color: '#B49EDD', price: 30 },
  { id: 'star_boots', label: 'Yıldızlı çizme', color: '#D9A86C', price: 50 },
];

export const ROOM_THEMES: (WardrobeOption & {
  wall: string;
  wallAccent: string;
  floor: string;
  rug: string;
})[] = [
  {
    id: 'secret_hq',
    label: 'Pembe Gizli Üs',
    color: '#FCE4EE',
    wall: '#FFF0F6',
    wallAccent: '#F5D0E2',
    floor: '#F3DFC8',
    rug: '#C9B6E8',
  },
  {
    id: 'lavender_loft',
    label: 'Lavanta Çatı Katı',
    color: '#EFE8FA',
    wall: '#F3EEFC',
    wallAccent: '#D8C8F2',
    floor: '#E9DCCB',
    rug: '#F5A9C4',
    price: 60,
  },
  {
    id: 'mint_garden',
    label: 'Nane Bahçe Odası',
    color: '#E5F6EC',
    wall: '#EDF9F2',
    wallAccent: '#C5EAD4',
    floor: '#EFE0C6',
    rug: '#F9E2A0',
    price: 75,
  },
  {
    id: 'butter_bakery',
    label: 'Tereyağı Kurabiye Üssü',
    color: '#FDF5DB',
    wall: '#FFF9E8',
    wallAccent: '#F7E1A4',
    floor: '#EACFB0',
    rug: '#AFD4F0',
    price: 75,
  },
];
