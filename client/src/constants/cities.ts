export interface CityOptionItem {
  name: string
  pinyin: string
}

export interface CityGroup {
  letter: string
  cities: CityOptionItem[]
}

export const CITY_GROUPS: CityGroup[] = [
  {
    letter: 'B',
    cities: [
      { name: '北京市', pinyin: 'beijing' },
      { name: '保定市', pinyin: 'baoding' },
      { name: '包头市', pinyin: 'baotou' }
    ]
  },
  {
    letter: 'C',
    cities: [
      { name: '成都市', pinyin: 'chengdu' },
      { name: '重庆市', pinyin: 'chongqing' },
      { name: '长沙市', pinyin: 'changsha' },
      { name: '长春市', pinyin: 'changchun' },
      { name: '常州市', pinyin: 'changzhou' }
    ]
  },
  {
    letter: 'D',
    cities: [
      { name: '大连市', pinyin: 'dalian' },
      { name: '东莞市', pinyin: 'dongguan' }
    ]
  },
  {
    letter: 'F',
    cities: [
      { name: '福州市', pinyin: 'fuzhou' },
      { name: '佛山市', pinyin: 'foshan' }
    ]
  },
  {
    letter: 'G',
    cities: [
      { name: '广州市', pinyin: 'guangzhou' },
      { name: '贵阳市', pinyin: 'guiyang' }
    ]
  },
  {
    letter: 'H',
    cities: [
      { name: '杭州市', pinyin: 'hangzhou' },
      { name: '合肥市', pinyin: 'hefei' },
      { name: '哈尔滨市', pinyin: 'haerbin' },
      { name: '海口市', pinyin: 'haikou' },
      { name: '淮安市', pinyin: 'huaian' }
    ]
  },
  {
    letter: 'J',
    cities: [
      { name: '济南市', pinyin: 'jinan' },
      { name: '嘉兴市', pinyin: 'jiaxing' },
      { name: '金华市', pinyin: 'jinhua' }
    ]
  },
  {
    letter: 'K',
    cities: [
      { name: '昆明市', pinyin: 'kunming' },
      { name: '昆山市', pinyin: 'kunshan' }
    ]
  },
  {
    letter: 'L',
    cities: [
      { name: '兰州市', pinyin: 'lanzhou' },
      { name: '连云港市', pinyin: 'lianyungang' },
      { name: '洛阳市', pinyin: 'luoyang' }
    ]
  },
  {
    letter: 'N',
    cities: [
      { name: '南京市', pinyin: 'nanjing' },
      { name: '宁波市', pinyin: 'ningbo' },
      { name: '南昌市', pinyin: 'nanchang' },
      { name: '南通市', pinyin: 'nantong' },
      { name: '南宁市', pinyin: 'nanning' }
    ]
  },
  {
    letter: 'Q',
    cities: [
      { name: '青岛市', pinyin: 'qingdao' },
      { name: '泉州市', pinyin: 'quanzhou' }
    ]
  },
  {
    letter: 'S',
    cities: [
      { name: '上海市', pinyin: 'shanghai' },
      { name: '深圳市', pinyin: 'shenzhen' },
      { name: '苏州市', pinyin: 'suzhou' },
      { name: '沈阳市', pinyin: 'shenyang' },
      { name: '石家庄市', pinyin: 'shijiazhuang' },
      { name: '宿迁市', pinyin: 'suqian' }
    ]
  },
  {
    letter: 'T',
    cities: [
      { name: '天津市', pinyin: 'tianjin' },
      { name: '太原市', pinyin: 'taiyuan' },
      { name: '泰州市', pinyin: 'taizhou' }
    ]
  },
  {
    letter: 'W',
    cities: [
      { name: '武汉市', pinyin: 'wuhan' },
      { name: '无锡市', pinyin: 'wuxi' },
      { name: '温州市', pinyin: 'wenzhou' }
    ]
  },
  {
    letter: 'X',
    cities: [
      { name: '徐州市', pinyin: 'xuzhou' },
      { name: '西安市', pinyin: 'xian' },
      { name: '厦门市', pinyin: 'xiamen' }
    ]
  },
  {
    letter: 'Y',
    cities: [
      { name: '扬州市', pinyin: 'yangzhou' },
      { name: '烟台市', pinyin: 'yantai' },
      { name: '盐城市', pinyin: 'yancheng' }
    ]
  },
  {
    letter: 'Z',
    cities: [
      { name: '郑州市', pinyin: 'zhengzhou' },
      { name: '珠海市', pinyin: 'zhuhai' },
      { name: '镇江市', pinyin: 'zhenjiang' }
    ]
  }
]
