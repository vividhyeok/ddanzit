const illustrations: Record<string, string> = {
    trees: '햇빛이 스미는 숲', sky: '저녁빛 구름', street: '등불이 켜진 골목',
    objects: '탁자 위의 도자기', senses: '창가의 햇빛에 닿는 손',
    tea: '김이 오르는 찻잔', paper: '종이로 접은 새', space: '고리가 있는 행성',
    nature: '이끼 사이로 흐르는 강', city: '운하가 흐르는 마을',
    fabric: '접힌 천과 직조 무늬', shadow: '바닥에 드리운 햇빛', balance: '탁자 위에 놓인 작은 물건',
    kitchen: '과일이 놓인 부엌', threshold: '들판으로 열리는 문', workshop: '작은 발명품이 놓인 작업실',
    music: '탁자 위의 악기', language: '종이에 그린 상형 무늬',
};

export default function Art({ theme = 'trees' }: { theme?: string }) {
    const name = Object.hasOwn(illustrations, theme) ? theme : 'trees';
    return <img className={`illustration painting art-${name}`}
        src={`${import.meta.env.BASE_URL}art/${name}.webp`}
        width={358} height={358} alt={illustrations[name]} />;
}
