import { db } from "./db";
import { 
  cruiseLines, 
  ships, 
  destinations, 
  cruiseItineraries, 
  cruiseSailings, 
  cabinCategories, 
  sailingCabinPrices,
  itineraryPorts,
  bookings,
  users
} from "@shared/schema";

export async function seedDatabase() {
  console.log("샘플 크루즈 데이터 삽입 시작...");
  
  // 기존 데이터 정리 (외래키 제약 때문에 순서 중요)
  try {
    await db.delete(bookings);
    await db.delete(sailingCabinPrices);
    await db.delete(cruiseSailings);
    await db.delete(itineraryPorts);
    await db.delete(cruiseItineraries);
    await db.delete(cabinCategories);
    await db.delete(ships);
    await db.delete(destinations);
    await db.delete(cruiseLines);
    // 샘플 유저 삭제
    await db.delete(users).where(
      db.sql`user_id LIKE 'sample-user-%'` as any
    ).catch(() => {});
    console.log("기존 크루즈 데이터 삭제 완료");
  } catch (e) {
    console.log("데이터 삭제 중 오류 (무시됨):", (e as any).message);
  }

  // 사용자 삭제: UPDATE NOT IN 방식으로 시도
  try {
    const { sql } = await import("drizzle-orm");
    await db.execute(sql`DELETE FROM public."users" WHERE "id" LIKE 'sample-user-%'`);
  } catch (e) {
    // silent
  }

  // 샘플 유저 생성 - UUID 사용으로 중복 방지
  const sampleUsers = [
    { email: "kim@example.com", firstName: "철수", lastName: "김", role: "user" },
    { email: "lee@example.com", firstName: "영희", lastName: "이", role: "user" },
    { email: "park@example.com", firstName: "민준", lastName: "박", role: "user" },
    { email: "choi@example.com", firstName: "지은", lastName: "최", role: "user" },
    { email: "jung@example.com", firstName: "수현", lastName: "정", role: "user" }
  ];

  const insertedUsers = await db.insert(users).values(sampleUsers).returning();
  console.log(`${insertedUsers.length}개 샘플 유저 생성됨`);

  // 1. 크루즈 라인 추가
  const cruiseLineData = [
    {
      name: "로열 캐리비안",
      code: "RC",
      logo: "/images/cruise-lines/royal-caribbean.png",
      description: "세계 최고의 크루즈 라인으로 혁신적인 시설과 서비스를 제공합니다."
    },
    {
      name: "노르웨이안 크루즈",
      code: "NCL",
      logo: "/images/cruise-lines/norwegian.png",
      description: "자유로운 분위기의 크루즈 라인으로 다양한 연령대가 즐길 수 있습니다."
    },
    {
      name: "MSC 크루즈",
      code: "MSC",
      logo: "/images/cruise-lines/msc.png",
      description: "유럽의 감성과 지중해의 아름다움을 선사하는 크루즈 라인입니다."
    },
    {
      name: "프린세스 크루즈",
      code: "PRINCESS",
      logo: "/images/cruise-lines/princess.png",
      description: "우아하고 세련된 크루즈 경험을 제공하는 프리미엄 크루즈 라인입니다."
    },
    {
      name: "카니발 크루즈",
      code: "CCL",
      logo: "/images/cruise-lines/carnival.png",
      description: "재미있고 활기찬 크루즈 경험을 가족과 함께 즐길 수 있습니다."
    }
  ];

  const insertedCruiseLines = await db.insert(cruiseLines).values(cruiseLineData).returning();
  console.log(`${insertedCruiseLines.length}개 크루즈 라인 추가됨`);

  // 2. 목적지 추가 - 8개 지역별로 구성
  const destinationData = [
    // 동남아시아
    {
      name: "방콕",
      code: "BKK",
      region: "동남아시아",
      country: "태국",
      description: "동남아시아의 관문이자 황금 사원의 도시",
      images: ["https://images.unsplash.com/photo-1563492065-c88b0ad30de1"],
      latitude: "13.7563",
      longitude: "100.5018"
    },
    {
      name: "싱가포르",
      code: "SIN",
      region: "동남아시아",
      country: "싱가포르",
      description: "현대적인 도시국가이자 동서양 문화의 만남",
      images: ["https://images.unsplash.com/photo-1525625293386-3f8f99389edd"],
      latitude: "1.3521",
      longitude: "103.8198"
    },
    {
      name: "호치민시",
      code: "HCM",
      region: "동남아시아",
      country: "베트남",
      description: "베트남의 활기찬 도시로 문화와 음식이 풍부합니다.",
      images: ["https://images.unsplash.com/photo-1512207736139-c5dc34d53af0"],
      latitude: "10.7769",
      longitude: "106.7009"
    },
    // 알래스카
    {
      name: "주노",
      code: "JNU",
      region: "알래스카",
      country: "미국",
      description: "빙하와 야생동물의 낙원",
      images: ["https://images.unsplash.com/photo-1506905925346-21bda4d32df4"],
      latitude: "58.3019",
      longitude: "-134.4197"
    },
    {
      name: "클래튼",
      code: "KTNW",
      region: "알래스카",
      country: "미국",
      description: "알래스카의 역사와 문화를 담은 도시",
      images: ["https://images.unsplash.com/photo-1506905925346-21bda4d32df4"],
      latitude: "55.2744",
      longitude: "-131.6331"
    },
    // 동유럽
    {
      name: "부다페스트",
      code: "BUD",
      region: "동유럽",
      country: "헝가리",
      description: "도나우강의 진주로 불리는 우아한 도시",
      images: ["https://images.unsplash.com/photo-1570115038989-3be5c5b47f5f"],
      latitude: "47.4979",
      longitude: "19.0402"
    },
    {
      name: "크로아티아 (더브로브닉)",
      code: "DBV",
      region: "동유럽",
      country: "크로아티아",
      description: "아드리아해의 진주, 중세 도시의 매력",
      images: ["https://images.unsplash.com/photo-1488646953014-85cb44e25828"],
      latitude: "42.6412",
      longitude: "18.1084"
    },
    // 서유럽
    {
      name: "바르셀로나",
      code: "BCN",
      region: "서유럽",
      country: "스페인",
      description: "가우디의 건축과 지중해의 아름다움이 어우러진 도시",
      images: ["https://images.unsplash.com/photo-1511527661048-7fe73d85e9a4"],
      latitude: "41.3851",
      longitude: "2.1734"
    },
    {
      name: "로마 (치비타베키아)",
      code: "ROM",
      region: "서유럽",
      country: "이탈리아",
      description: "영원한 도시 로마와 가까운 크루즈 항구",
      images: ["https://images.unsplash.com/photo-1552832230-c0197dd311b5"],
      latitude: "42.0942",
      longitude: "11.7914"
    },
    {
      name: "파리 (르아브르)",
      code: "LHR",
      region: "서유럽",
      country: "프랑스",
      description: "예술과 문화의 도시 파리로 향하는 항구",
      images: ["https://images.unsplash.com/photo-1502602898657-3e91760cbb34"],
      latitude: "49.1167",
      longitude: "0.1667"
    },
    // 카리브해
    {
      name: "나소",
      code: "NAS",
      region: "카리브해",
      country: "바하마",
      description: "카리브해의 낙원으로 아름다운 백사장이 특징입니다.",
      images: ["https://images.unsplash.com/photo-1559827260-dc66d52bef19"],
      latitude: "25.0834",
      longitude: "-77.3496"
    },
    {
      name: "코즈멜",
      code: "CZM",
      region: "카리브해",
      country: "멕시코",
      description: "스노클링과 다이빙의 천국",
      images: ["https://images.unsplash.com/photo-1506905925346-21bda4d32df4"],
      latitude: "20.3910",
      longitude: "-86.9342"
    },
    // 제주
    {
      name: "제주 (강정항)",
      code: "CJU",
      region: "제주",
      country: "대한민국",
      description: "신혼부부와 가족 여행객들이 선호하는 한국 크루즈 출발지",
      images: ["https://images.unsplash.com/photo-1528127269029-c440edc5a5cd"],
      latitude: "33.2426",
      longitude: "126.3035"
    },
    // 상해
    {
      name: "상해",
      code: "SHA",
      region: "상해",
      country: "중국",
      description: "동양의 베니스로 불리는 현대적인 항구도시",
      images: ["https://images.unsplash.com/photo-1506905925346-21bda4d32df4"],
      latitude: "31.2304",
      longitude: "121.4737"
    }
  ];

  const insertedDestinations = await db.insert(destinations).values(destinationData).returning();
  console.log(`${insertedDestinations.length}개 목적지 추가됨`);

  // 3. 선박 추가 - 각 크루즈 라인별 5개씩 (총 25개)
  const shipData: any[] = [];
  const shipNames = [
    ["심포니 오브 더 시즈", "알러지 오브 더 시즈", "해몬디 오브 더 시즈", "원더 오브 더 시즈", "익스플로러 오브 더 시즈"],
    ["노르웨이안 에픽", "노르웨이안 블리스", "노르웨이안 엔코어", "노르웨이안 프라이드", "노르웨이안 주이"],
    ["MSC 벨리시마", "MSC 그란디오사", "MSC 뉴소라", "MSC 유니버스", "MSC 애틀란티카"],
    ["그랜드 프린세스", "롤럴 프린세스", "아일랜드 프린세스", "컨퀘스트 프린세스", "사파이어 프린세스"],
    ["카니발 드림", "카니발 글로리", "카니발 미라클", "카니발 스피릿", "카니발 트리뷰트"]
  ];

  for (let i = 0; i < insertedCruiseLines.length; i++) {
    for (let j = 0; j < 5; j++) {
      shipData.push({
        name: shipNames[i][j],
        cruiseLineId: insertedCruiseLines[i].id,
        capacity: Math.floor(3500 + Math.random() * 2500),
        yearBuilt: 2015 + Math.floor(Math.random() * 9),
        description: `${insertedCruiseLines[i].name}의 ${j + 1}번째 플래그십 선박으로 최신 시설을 갖추고 있습니다.`,
        images: [
          "https://images.unsplash.com/photo-1578662996442-48f60103fc96",
          "https://images.unsplash.com/photo-1544551763-46a013bb70d5"
        ],
        amenities: ["에어컨", "미니바", "TV", "욕실", "금고", "무료 WiFi", "피트니스센터", "스파", "극장", "카지노"]
      });
    }
  }

  const insertedShips = await db.insert(ships).values(shipData).returning();
  console.log(`${insertedShips.length}개 선박 추가됨`);

  // 4. 크루즈 일정 추가 - 각 라인별 5개씩
  const itineraryData: any[] = [];
  const itineraryNames = [
    // RC
    [
      "동남아시아 7박 8일",
      "알래스카 빙하 5박 6일",
      "동유럽 크루즈 6박 7일",
      "카리브 럭셔리 7박 8일",
      "제주-상해 환상 5박 6일"
    ],
    // NCL
    [
      "동남아 프리스타일 크루즈 7박",
      "알래스카 야생동물 탐험 6박",
      "발칸 반도 여행 7박",
      "카리브 해상 휴양 7박",
      "아시아 크루즈 여정 6박"
    ],
    // MSC
    [
      "지중해 황금 루트 5박",
      "동남아 프리미엄 크루즈 8박",
      "크로아티아 해변 크루즈 7박",
      "카리브 고급 크루즈 8박",
      "동양 미스터리 크루즈 6박"
    ],
    // Princess
    [
      "유럽 프리미엄 크루즈 10박",
      "알래스카 탐험 여행 7박",
      "지중해 우아함 5박",
      "카리브 럭셔리 크루즈 7박",
      "아시아 문화 체험 8박"
    ],
    // Carnival
    [
      "동남아 가족 크루즈 7박",
      "알래스카 모험 6박",
      "카리브 행복 크루즈 6박",
      "멕시코 휴가 5박",
      "제주-상해 이코노미 크루즈 5박"
    ]
  ];

  const regions = ["동남아시아", "알래스카", "동유럽", "카리브해", "동남아시아"];
  
  for (let i = 0; i < insertedCruiseLines.length; i++) {
    for (let j = 0; j < 5; j++) {
      const shipIndex = i * 5 + j;
      itineraryData.push({
        name: itineraryNames[i][j],
        shipId: insertedShips[shipIndex].id,
        cruiseLineId: insertedCruiseLines[i].id,
        duration: 5 + Math.floor(Math.random() * 5),
        region: regions[i],
        cruiseType: "Ocean",
        description: `${itineraryNames[i][j]} 크루즈로 잊지 못할 추억을 만드세요.`,
        highlights: [
          "현지 문화 체험",
          "독특한 음식 문화 탐방",
          "럭셔리 쇼핑 경험",
          "해양 레저 활동",
          "프리미엄 엔터테인먼트"
        ],
        inclusions: [
          "모든 식사 포함",
          "선내 엔터테인먼트",
          "무료 WiFi",
          "짐 서비스",
          "24시간 룸서비스"
        ],
        tags: ["인기", "2026년도", "가족여행", "문화체험"],
        images: [
          "https://images.unsplash.com/photo-1578662996442-48f60103fc96",
          "https://images.unsplash.com/photo-1563492065-c88b0ad30de1"
        ]
      });
    }
  }

  const insertedItineraries = await db.insert(cruiseItineraries).values(itineraryData).returning();
  console.log(`${insertedItineraries.length}개 크루즈 일정 추가됨`);

  // 5. 항구별 일정 추가
  const portData: any[] = [];
  for (let i = 0; i < insertedItineraries.length; i++) {
    const numPorts = Math.floor(Math.random() * 3) + 2; // 2-4개 항구
    for (let day = 1; day <= numPorts; day++) {
      portData.push({
        itineraryId: insertedItineraries[i].id,
        destinationId: insertedDestinations[Math.floor(Math.random() * insertedDestinations.length)].id,
        dayNumber: day,
        arrivalTime: day === 1 ? null : `${6 + Math.floor(Math.random() * 6)}:00`,
        departureTime: day === 1 ? `${18 + Math.floor(Math.random() * 3)}:00` : `${18 + Math.floor(Math.random() * 4)}:00`,
        isSeaDay: Math.random() > 0.6,
        activities: ["현지 관광", "쇼핑", "음식 투어", "문화 체험", "해변 휴식", "액티비티 투어"]
      });
    }
  }

  await db.insert(itineraryPorts).values(portData);
  console.log("항구별 일정 추가됨");

  // 6. 크루즈 출항일 추가 - 2026년도 일정 25개
  const sailingData: any[] = [];
  const startDate = new Date(2026, 0, 15); // 2026년 1월 15일
  
  for (let i = 0; i < insertedItineraries.length; i++) {
    const itinerary = insertedItineraries[i];
    const sailingDate = new Date(startDate);
    sailingDate.setDate(sailingDate.getDate() + i * 20); // 각 일정마다 20일씩 차이
    
    const returnDate = new Date(sailingDate);
    returnDate.setDate(returnDate.getDate() + itinerary.duration);
    
    sailingData.push({
      itineraryId: itinerary.id,
      departureDate: sailingDate.toISOString().split('T')[0],
      returnDate: returnDate.toISOString().split('T')[0],
      departurePortId: insertedDestinations[Math.floor(Math.random() * insertedDestinations.length)].id,
      basePrice: Math.floor(1000 + Math.random() * 9000) * 100,
      currency: "KRW",
      availableSlots: 300 + Math.floor(Math.random() * 200),
      isSpecialOffer: Math.random() > 0.7,
      discountPercentage: Math.floor(Math.random() * 20)
    });
  }

  const insertedSailings = await db.insert(cruiseSailings).values(sailingData).returning();
  console.log(`${insertedSailings.length}개 크루즈 출항일 추가됨`);

  // 7. 객실 카테고리 추가
  const cabinData: any[] = [];
  const cabinTypes = [
    { name: "내부 객실", code: "IN", capacity: 2, price: 500000 },
    { name: "바다 조망 객실", code: "OV", capacity: 2, price: 700000 },
    { name: "발코니 객실", code: "BL", capacity: 4, price: 900000 },
    { name: "주니어 스위트", code: "JS", capacity: 2, price: 1200000 },
    { name: "로얄 스위트", code: "RS", capacity: 2, price: 1600000 }
  ];

  for (let i = 0; i < insertedShips.length; i++) {
    for (let j = 0; j < 3; j++) {
      cabinData.push({
        shipId: insertedShips[i].id,
        name: cabinTypes[j].name,
        code: cabinTypes[j].code,
        description: `${cabinTypes[j].name}로 편안한 크루즈 경험을 제공합니다.`,
        maxOccupancy: cabinTypes[j].capacity,
        amenities: ["개인 욕실", "에어컨", "TV", "미니바", "금고"],
        images: ["https://images.unsplash.com/photo-1578662996442-48f60103fc96"],
        deckLocation: `${5 + j}-${12 + j}층`,
        sizeSqm: 14 + j * 4
      });
    }
  }

  const insertedCabins = await db.insert(cabinCategories).values(cabinData).returning();
  console.log(`${insertedCabins.length}개 객실 카테고리 추가됨`);

  // 8. 객실 가격 추가
  const priceData: any[] = [];
  for (let i = 0; i < insertedSailings.length; i++) {
    const sailing = insertedSailings[i];
    const ship = insertedShips[Math.floor(i / 5) * 5 + Math.floor(Math.random() * 5)];
    const shipcabins = insertedCabins.filter(c => c.shipId === ship.id).slice(0, 3);
    
    for (const cabin of shipcabins) {
      priceData.push({
        sailingId: sailing.id,
        cabinCategoryId: cabin.id,
        price: Math.floor(500000 + Math.random() * 2000000).toString(),
        availableCabins: Math.floor(Math.random() * 50) + 5
      });
    }
  }

  await db.insert(sailingCabinPrices).values(priceData);
  console.log("객실 가격 정보 추가됨");

  // 9. 예약 데이터 추가 - 5명 샘플
  const bookingData: any[] = [];

  for (let i = 0; i < 5; i++) {
    const sailing = insertedSailings[i];
    const cabin = insertedCabins[i % insertedCabins.length];
    
    bookingData.push({
      sailingId: sailing.id,
      cabinCategoryId: cabin.id,
      userId: insertedUsers[i].id,
      bookingReference: "TM" + Math.random().toString(36).substr(2, 11).toUpperCase(),
      status: "confirmed",
      totalPrice: Math.floor(Math.random() * 5000000 + 2000000),
      currency: "KRW",
      adults: 2,
      children: Math.floor(Math.random() * 2),
      infants: Math.floor(Math.random() * 2),
      passengers: [
        { name: insertedUsers[i].firstName + " " + insertedUsers[i].lastName, type: "adult", passportNumber: "P" + Math.random().toString().substr(2, 10).toUpperCase() }
      ]
    });
  }

  await db.insert(bookings).values(bookingData);
  console.log("5개 예약 데이터 추가됨");

  console.log("✅ 모든 샘플 데이터 삽입 완료!");
}

// 직접 실행 시
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase().catch(console.error);
}
