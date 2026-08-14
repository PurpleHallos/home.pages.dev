const UID = '1504009409';

const REGION_LABEL = { OS: 'Asia', EU: 'Europe', US: 'America', CHT: 'TW/HK/MO' };

// Source: https://github.com/EnkaNetwork/API-docs/blob/master/store/zzz/avatars.json + locs.json (en)
const AGENT_DATA = {
    1011: { name: "Anby", icon: "/ui/zzz/IconRoleCircle01.png", rarity: 3, element: "Elec", profession: "Stun" },
    1021: { name: "Nekomata", icon: "/ui/zzz/IconRoleCircle11.png", rarity: 4, element: "Physics", profession: "Attack" },
    1031: { name: "Nicole", icon: "/ui/zzz/IconRoleCircle12.png", rarity: 3, element: "Ether", profession: "Support" },
    1041: { name: "Soldier 11", icon: "/ui/zzz/IconRoleCircle05.png", rarity: 4, element: "Fire", profession: "Attack" },
    1051: { name: "Yidhari", icon: "/ui/zzz/IconRoleCircle52.png", rarity: 4, element: "Ice", profession: "Rupture" },
    1061: { name: "Corin", icon: "/ui/zzz/IconRoleCircle09.png", rarity: 3, element: "Physics", profession: "Attack" },
    1071: { name: "Caesar", icon: "/ui/zzz/IconRoleCircle25.png", rarity: 4, element: "Physics", profession: "Defense" },
    1081: { name: "Billy", icon: "/ui/zzz/IconRoleCircle10.png", rarity: 3, element: "Physics", profession: "Attack" },
    1091: { name: "Miyabi", icon: "/ui/zzz/IconRoleCircle13.png", rarity: 4, element: "Frost/Ice", profession: "Anomaly" },
    1101: { name: "Koleda", icon: "/ui/zzz/IconRoleCircle14.png", rarity: 4, element: "Fire", profession: "Stun" },
    1111: { name: "Anton", icon: "/ui/zzz/IconRoleCircle15.png", rarity: 3, element: "Elec", profession: "Attack" },
    1121: { name: "Ben", icon: "/ui/zzz/IconRoleCircle16.png", rarity: 3, element: "Fire", profession: "Defense" },
    1131: { name: "Soukaku", icon: "/ui/zzz/IconRoleCircle17.png", rarity: 3, element: "Ice", profession: "Support" },
    1141: { name: "Lycaon", icon: "/ui/zzz/IconRoleCircle18.png", rarity: 4, element: "Ice", profession: "Stun" },
    1151: { name: "Lucy", icon: "/ui/zzz/IconRoleCircle27.png", rarity: 3, element: "Fire", profession: "Support" },
    1161: { name: "Lighter", icon: "/ui/zzz/IconRoleCircle26.png", rarity: 4, element: "Fire", profession: "Stun" },
    1171: { name: "Burnice", icon: "/ui/zzz/IconRoleCircle32.png", rarity: 4, element: "Fire", profession: "Anomaly" },
    1181: { name: "Grace", icon: "/ui/zzz/IconRoleCircle20.png", rarity: 4, element: "Elec", profession: "Anomaly" },
    1191: { name: "Ellen", icon: "/ui/zzz/IconRoleCircle21.png", rarity: 4, element: "Ice", profession: "Attack" },
    1201: { name: "Harumasa", icon: "/ui/zzz/IconRoleCircle35.png", rarity: 4, element: "Elec", profession: "Attack" },
    1211: { name: "Rina", icon: "/ui/zzz/IconRoleCircle22.png", rarity: 4, element: "Elec", profession: "Support" },
    1221: { name: "Yanagi", icon: "/ui/zzz/IconRoleCircle31.png", rarity: 4, element: "Elec", profession: "Anomaly" },
    1241: { name: "Zhu Yuan", icon: "/ui/zzz/IconRoleCircle23.png", rarity: 4, element: "Ether", profession: "Attack" },
    1251: { name: "Qingyi", icon: "/ui/zzz/IconRoleCircle29.png", rarity: 4, element: "Elec", profession: "Stun" },
    1261: { name: "Jane", icon: "/ui/zzz/IconRoleCircle24.png", rarity: 4, element: "Physics", profession: "Anomaly" },
    1271: { name: "Seth", icon: "/ui/zzz/IconRoleCircle30.png", rarity: 3, element: "Elec", profession: "Defense" },
    1281: { name: "Piper", icon: "/ui/zzz/IconRoleCircle28.png", rarity: 3, element: "Physics", profession: "Anomaly" },
    1291: { name: "Hugo", icon: "/ui/zzz/IconRoleCircle42.png", rarity: 4, element: "Ice", profession: "Attack" },
    1301: { name: "Orphie & Magus", icon: "/ui/zzz/IconRoleCircle49.png", rarity: 4, element: "Fire", profession: "Attack" },
    1311: { name: "Astra Yao", icon: "/ui/zzz/IconRoleCircle36.png", rarity: 4, element: "Ether", profession: "Support" },
    1321: { name: "Evelyn", icon: "/ui/zzz/IconRoleCircle37.png", rarity: 4, element: "Fire", profession: "Attack" },
    1331: { name: "Vivian", icon: "/ui/zzz/IconRoleCircle41.png", rarity: 4, element: "Ether", profession: "Anomaly" },
    1341: { name: "Zhao", icon: "/ui/zzz/IconRoleCircle56.png", rarity: 4, element: "Ice", profession: "Defense" },
    1351: { name: "Pulchra", icon: "/ui/zzz/IconRoleCircle38.png", rarity: 3, element: "Physics", profession: "Stun" },
    1361: { name: "Trigger", icon: "/ui/zzz/IconRoleCircle39.png", rarity: 4, element: "Elec", profession: "Stun" },
    1371: { name: "Yixuan", icon: "/ui/zzz/IconRoleCircle44.png", rarity: 4, element: "Auric Ether/Ether", profession: "Rupture" },
    1381: { name: "Soldier 0 - Anby", icon: "/ui/zzz/IconRoleCircle40.png", rarity: 4, element: "Elec", profession: "Attack" },
    1391: { name: "Ju Fufu", icon: "/ui/zzz/IconRoleCircle43.png", rarity: 4, element: "Fire", profession: "Stun" },
    1401: { name: "Alice", icon: "/ui/zzz/IconRoleCircle46.png", rarity: 4, element: "Physics", profession: "Anomaly" },
    1411: { name: "Yuzuha", icon: "/ui/zzz/IconRoleCircle47.png", rarity: 4, element: "Physics", profession: "Support" },
    1421: { name: "Pan Yinhu", icon: "/ui/zzz/IconRoleCircle45.png", rarity: 3, element: "Physics", profession: "Defense" },
    1431: { name: "Ye Shunguang", icon: "/ui/zzz/IconRoleCircle55.png", rarity: 4, element: "Physics", profession: "Attack" },
    1441: { name: "Manato", icon: "/ui/zzz/IconRoleCircle51.png", rarity: 3, element: "Fire", profession: "Rupture" },
    1451: { name: "Lucia", icon: "/ui/zzz/IconRoleCircle50.png", rarity: 4, element: "Ether", profession: "Support" },
    1461: { name: "Seed", icon: "/ui/zzz/IconRoleCircle48.png", rarity: 4, element: "Elec", profession: "Attack" },
    1471: { name: "Banyue", icon: "/ui/zzz/IconRoleCircle53.png", rarity: 4, element: "Fire", profession: "Rupture" },
    1481: { name: "Dialyn", icon: "/ui/zzz/IconRoleCircle54.png", rarity: 4, element: "Physics", profession: "Stun" },
    1491: { name: "Sunna", icon: "/ui/zzz/IconRoleCircle58.png", rarity: 4, element: "Physics", profession: "Support" },
    1501: { name: "Aria", icon: "/ui/zzz/IconRoleCircle57.png", rarity: 4, element: "Ether", profession: "Anomaly" },
    1511: { name: "Nangong Yu", icon: "/ui/zzz/IconRoleCircle59.png", rarity: 4, element: "Ether", profession: "Stun" },
    1521: { name: "Cissia", icon: "/ui/zzz/IconRoleCircle60.png", rarity: 4, element: "Elec", profession: "Attack" },
    1531: { name: "Starlight - Billy", icon: "/ui/zzz/IconRoleCircle62.png", rarity: 4, element: "Physics", profession: "Rupture" },
    1541: { name: "Promeia", icon: "/ui/zzz/IconRoleCircle61.png", rarity: 4, element: "Ice", profession: "Anomaly" },
    1551: { name: "Pyrois", icon: "/ui/zzz/IconRoleCircle63.png", rarity: 4, element: "Ether", profession: "Attack" },
    1561: { name: "Velina", icon: "/ui/zzz/IconRoleCircle64.png", rarity: 4, element: "Wind", profession: "Anomaly" },
    1571: { name: "Norma", icon: "/ui/zzz/IconRoleCircle65.png", rarity: 4, element: "Fire", profession: "Stun" },
    1581: { name: "Remielle", icon: "/ui/zzz/IconRoleCircle67.png", rarity: 4, element: "Lumen", profession: "Anomaly" },
    1591: { name: "Sigrid", icon: "/ui/zzz/IconRoleCircle66.png", rarity: 4, element: "Ice", profession: "Attack" }
};

function buildAgent(a) {
    const info = AGENT_DATA[a.Id] || { name: `Agent ${a.Id}`, icon: null, rarity: 3, element: '', profession: '' };
    const bodyIcon = info.icon ? info.icon.replace('IconRoleCircle', 'IconRole') : null;
    return {
        id: a.Id,
        name: info.name,
        iconUrl: bodyIcon ? `https://enka.network${bodyIcon}` : null,
        rank: info.rarity >= 4 ? 'S' : 'A',
        element: info.element,
        profession: info.profession,
        level: a.Level,
        promotionLevel: a.PromotionLevel,
        mindscape: Math.max(0, (a.TalentLevel || 1) - 1),
        coreSkill: a.CoreSkillEnhancement || 0
    };
}

export async function onRequestGet() {
    try {
        const res = await fetch(`https://enka.network/api/zzz/uid/${UID}`, {
            headers: { 'User-Agent': 'PurpleHallosSite/1.0 (+https://purplehallos.com)' }
        }).then(r => r.json());

        const player = res.PlayerInfo;
        const profile = player && player.SocialDetail && player.SocialDetail.ProfileDetail;
        if (!profile) {
            return json({ available: false });
        }

        const showcase = (player.ShowcaseDetail && player.ShowcaseDetail.AvatarList) || [];

        return json({
            available: true,
            uid: res.uid,
            nickname: profile.Nickname || 'Proxy',
            level: profile.Level,
            region: REGION_LABEL[res.region] || res.region,
            profileUrl: `https://enka.network/zzz/${res.uid}`,
            agents: showcase.map(buildAgent)
        });
    } catch (e) {
        return json({ available: false });
    }
}

function json(obj) {
    return new Response(JSON.stringify(obj), {
        headers: {
            'content-type': 'application/json',
            'cache-control': 'public, max-age=300'
        }
    });
}
