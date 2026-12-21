export const company = {
  name: 'Геометрия',
  address: 'Иркутск, ул. Баррикад, 51/3, 1 этаж',
  phone: '+7 904 155-99-22',
  messenger: 'https://wa.me/79041111348',
  map: 'https://2gis.ru/irkutsk/firm/70000001045030911',
}
export const categories = {
  kitchen: 'Кухни', wardrobe: 'Шкафы и гардеробные', living: 'Гостиные', bath: 'Ванные', kids: 'Детские', other: 'Другое',
}
export const works = [
  ['walnut', 'kitchen', 'Кухня с обеденным столом у полуострова', 1200, 806],
  ['closet', 'wardrobe', 'Гардеробная с подсветкой полок', 1440, 1920],
  ['panel', 'living', 'ТВ-зона с подвесной тумбой', 1011, 962],
  ['circle', 'bath', 'Тумба под круглым зеркалом', 853, 1066],
  ['coffee', 'kitchen', 'Кухня с рельефным полуостровом', 1440, 1080],
  ['stairs', 'kids', 'Детская с лестницей-стеллажом', 1280, 960],
  ['library', 'other', 'Кабинет со встроенной библиотекой', 1440, 1920],
  ['glass', 'kitchen', 'Кухня с подсвеченными витринами', 1200, 799],
  ['oak', 'living', 'Настенная композиция в гостиной', 1066, 1333],
  ['shelf', 'wardrobe', 'Шкаф с открытой нишей', 925, 831],
  ['white', 'kitchen', 'Светлая угловая кухня', 1080, 1350],
  ['sand', 'bath', 'Тумба с широкими ящиками', 1024, 1280],
  ['coral', 'kids', 'Шкаф с арочными фасадами', 1200, 1500],
  ['utility', 'other', 'Постирочная за фасадами шкафа', 1440, 1920],
  ['graphite', 'kitchen', 'Графитовая кухня с островом', 1200, 1600],
  ['sideboard', 'living', 'Комод за диваном', 1440, 1920],
  ['stone', 'kitchen', 'Кухня с подсветкой рабочей зоны', 1157, 868],
  ['grain', 'wardrobe', 'Встроенный шкаф и стеновая панель', 1440, 1800],
  ['screen', 'living', 'ТВ-зона с белым стеллажом', 1440, 1920],
  ['wood', 'kitchen', 'Кухня с высокими пеналами', 1440, 1471],
].map(([id, category, title, width, height]) => ({
  id, category, title, width, height,
  src: './showcase/photos/' + id + '.webp?v=eca8ea9b8a8e',
  thumb: './showcase/photos/' + id + '-sm.webp?v=eca8ea9b8a8e',
}))
