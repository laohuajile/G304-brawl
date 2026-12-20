(() => {
  "use strict";

  const PERF_LITE = false;
  if (PERF_LITE) {
    document.body.classList.add("perf-lite");
  }

  const TAU = Math.PI * 2;
  const FIXED_STEP = 1 / 120;
  const MAX_FRAME_DELTA = 0.1;
  const MIN_FIGHTER_SPEED = 235;
  const MAX_FIGHTER_SPEED = 530;
  const FIGHTER_RADIUS = 44;
  const FIGHTER_VISUAL_SCALE = 1.32;
  const FIGHTER_MOVE_SCALE = 0.85;
  const PROJECTILE_SPEED = 380;
  const PROJECTILE_LIFETIME = 6.5;
  const BATTLE_TIME_LIMIT = 180;

  function battleTimeLimit() {
    if (game.mode === "boss") {
      return 9999;
    }
    return settings.legacyProjectiles ? 120 : BATTLE_TIME_LIMIT;
  }
  const MELEE_DASH_SPEED = 1400;
  const MELEE_DASH_DURATION = 0.8;
  const SOLDIER_HP = 100;
  const SOLDIER_FIRE_INTERVAL = 5;
  const SOLDIER_LIFETIME = 15;
  const STRAIT_THICKNESS = 140;
  const STRAIT_SLOW = 0.5;
  const FOOTBALL_KICK_SPEED = 560;
  const FOOTBALL_MOVE_TIME = 5;
  const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", system-ui, sans-serif';

  const DESKTOP_WORLD = { width: 960, height: 960, wall: 18 };
  const PORTRAIT_WORLD = { width: 960, height: 960, wall: 18 };
  let WORLD = { ...DESKTOP_WORLD };
  let FIELD = {
    left: WORLD.wall,
    top: WORLD.wall,
    right: WORLD.width - WORLD.wall,
    bottom: WORLD.height - WORLD.wall
  };
  let worldMode = "desktop";
  let worldArenaScale = 1;

  const START_STATES = {
    desktop: [
      { x: 270, y: 420, vx: 286, vy: 204 },
      { x: 690, y: 420, vx: -274, vy: -212 }
    ],
    portrait: [
      { x: 300, y: 480, vx: 286, vy: 268 },
      { x: 660, y: 480, vx: -274, vy: -268 }
    ]
  };

  const CHARACTERS = [
    {
      id: "jige",
      name: "鸡哥",
      title: "地漏大王",
      role: "反制 · 消耗",
      color: "#ffd166",
      light: "#fff4bf",
      dark: "#b56d00",
      glow: "rgba(255, 209, 102, 0.2)",
      sprite: "assets/characters/jige.webp",
      portrait: "assets/portraits/jige.webp",
      summary: "靠「味还中」吃掉敌方技能，并让下一组地漏更痛。",
      active: {
        name: "地漏",
        cooldown: 12,
        short: "随机放置或投出两个地漏：放置的地漏触发一次即消失、11 秒后自动消失，每个 100 伤害并附加 4 秒流血；投出的地漏 100 伤害、无流血。",
        hud: "地漏 · 放置/投掷"
      },
      passive: {
        name: "味还中",
        cooldown: 25,
        short: "被技能命中时 50% 概率吸收，冷却 25 秒；吸收后下一组地漏 +50。",
        hud: "味还中 50%"
      }
    },
    {
      id: "rengzi",
      name: "扔子",
      title: "跳绳选手",
      role: "闪避 · 远程",
      color: "#b69cff",
      light: "#e9e0ff",
      dark: "#5840a8",
      glow: "rgba(182, 156, 255, 0.2)",
      sprite: "assets/characters/rengzi.webp",
      portrait: "assets/portraits/rengzi.webp",
      summary: "跳绳冷却好会自动展开 6.5 秒，期间自身移速大幅提升。",
      active: {
        name: "钢丝球",
        cooldown: 12,
        short: "向敌方当前方向扔出钢丝球，造成 200 伤害。",
        hud: "钢丝球"
      },
      passive: {
        name: "跳绳",
        cooldown: 26,
        short: "冷却好自动触发跳绳 6.5 秒，期间自身移速大幅提升（不再闪避技能）；触发后 26 秒冷却。",
        hud: "自动跳绳 6.5s"
      }
    },
    {
      id: "chenjinguo",
      name: "陈金国",
      title: "私老凤",
      role: "三段 · 恢复",
      color: "#ff8a5c",
      light: "#ffd4c3",
      dark: "#9f2b0e",
      glow: "rgba(255, 138, 92, 0.2)",
      sprite: "assets/characters/chenjinguo.webp",
      portrait: "assets/portraits/chenjinguo.webp",
      summary: "三次锁定直冲，命中会自损；结束后蹲坑回血并发射尿滴。",
      active: {
        name: "四风三件套",
        cooldown: 15,
        short: "分三次锁定敌人 1 秒后直冲 0.8 秒，每次命中 100 并自扣 50。",
        hud: "三次锁定冲刺"
      },
      passive: {
        name: "开大",
        cooldown: 0,
        short: "主动结束后蹲坑：每 3.5 秒 +75 生命，每 3.5 秒向敌方发射水滴，每滴 100 伤害。",
        hud: "开大"
      }
    },
    {
      id: "xiaotou",
      name: "肖头",
      title: "残血战神",
      role: "锁敌 · 成长",
      color: "#75e6a6",
      light: "#c9ffe0",
      dark: "#0e7a44",
      glow: "rgba(117, 230, 166, 0.2)",
      sprite: "assets/characters/xiaotou.webp",
      portrait: "assets/portraits/xiaotou.webp",
      summary: "锁定敌人后直冲，残血时每一层伤势都会提高伤害。",
      active: {
        name: "我直接打你",
        cooldown: 15,
        short: "停止并锁定敌人 2 秒，封印敌方主动技能；随后直冲 0.8 秒，命中造成高额伤害。",
        hud: "锁敌 2s → 直冲 0.8s"
      },
      passive: {
        name: "残血增伤",
        cooldown: 0,
        short: "生命低于 500 时，每损失 100 生命，主动技能伤害 +100，最多 +400。",
        hud: "生命<500增伤"
      }
    },
    {
      id: "liujin",
      name: "六斤",
      title: "姥姥附体",
      role: "召唤 · 反击",
      color: "#ff9bbd",
      light: "#ffd9e5",
      dark: "#a82e57",
      glow: "rgba(255, 155, 189, 0.2)",
      sprite: "assets/characters/liujin.webp",
      portrait: "assets/portraits/liujin.webp",
      summary: "扔出高达零件，姥姥替他分担技能伤害；姥姥倒下后会追击并让对手本局减速。",
      active: {
        name: "胶佬",
        cooldown: 13,
        short: "向敌方方向扔出一个高达零件，造成 200 伤害。",
        hud: "高达零件"
      },
      passive: {
        name: "姥姥附体",
        cooldown: 0,
        short: "姥姥初始 300 生命，跟随六斤并替六斤承担技能伤害的 30%（不再承担固定伤害）；姥姥倒下时触发「对吗?!!」追击 250 伤害，并让对手本局移速减慢。",
        hud: "姥姥附体"
      }
    },
    {
      id: "dingding",
      name: "丁丁",
      title: "甲沟炎",
      role: "冲撞 · 眩晕",
      color: "#ffb347",
      light: "#ffe0b0",
      dark: "#9b5500",
      glow: "rgba(255, 179, 71, 0.2)",
      sprite: "assets/characters/dingding.webp",
      portrait: "assets/portraits/dingding.webp",
      summary: "胃袋冲撞锁定直冲并眩晕对手；身体相撞会激怒甲沟炎。",
      active: {
        name: "胃袋冲撞",
        cooldown: 15,
        short: "锁定 1 秒后直冲 0.8 秒，命中造成 200 伤害并眩晕 2 秒，冻结敌方技能冷却 2 秒。",
        hud: "锁定 1s → 冲撞 0.8s"
      },
      passive: {
        name: "甲沟炎",
        cooldown: 0,
        short: "仅肉身相撞时 15% 概率触发，一局一次：追踪鞭腿 5 次，伤害 125 / 100 / 75 / 50 / 25；触发后丁丁永久减速并每秒损失 10 生命。",
        hud: "甲沟炎 15%"
      }
    },
    {
      id: "laojiang",
      name: "老蒋",
      title: "反攻大陆",
      role: "阵地 · 海峡",
      color: "#7db8ff",
      light: "#d6eaff",
      dark: "#24548f",
      glow: "rgba(125, 184, 255, 0.2)",
      sprite: "assets/characters/laojiang.png",
      summary: "围绕自身布置会射击的士兵，残血时用金圆券补充兵力。",
      active: {
        name: "反攻大陆",
        cooldown: 18,
        short: "3.5 秒内分两次在自身周围布置士兵🥶；士兵围绕老蒋，每个 30 血，每 5 秒发射 40 伤害子弹，并替老蒋承担 15% 伤害；最多同时存在 4 个。",
        hud: "布置士兵"
      },
      passive: {
        name: "金圆券大放送",
        cooldown: 60,
        short: "生命低于 500 时触发：将剩余生命的 20% 转化为金圆券，立即在身边增加 3 个士兵，并让所有士兵血量回满；冷却 60 秒。",
        hud: "金圆券 CD60s"
      }
    },
    {
      id: "darun",
      name: "大润",
      title: "米面",
      role: "中毒 · 学舌",
      color: "#f7e37a",
      light: "#fff8c9",
      dark: "#8d7a00",
      glow: "rgba(247, 227, 122, 0.2)",
      sprite: "assets/characters/darun.webp",
      portrait: "assets/portraits/darun.webp",
      summary: "米面能中毒也能自疗；被打中后会立即释放对手的主动技能。",
      active: {
        name: "米面",
        cooldown: 11,
        short: "扔出米面，命中敌方 200 伤害并附加 8 秒中毒；自己碰到则回复 150 生命。",
        hud: "米面"
      },
      passive: {
        name: "学舌",
        cooldown: 16,
        short: "受到敌方主动技能伤害后，立即释放对方技能（CD 16 秒），不再缩短主动 CD；释放后恢复米面。",
        hud: "学舌"
      }
    },
    {
      id: "dagou",
      name: "大狗",
      title: "足球",
      role: "控场 · 绊倒",
      color: "#c49aff",
      light: "#eadcff",
      dark: "#5b2e9b",
      glow: "rgba(196, 154, 255, 0.2)",
      sprite: "assets/characters/dagou.webp",
      portrait: "assets/portraits/dagou.webp",
      summary: "把足球踢成持续威胁，靠近对手时还能伸脚绊倒。",
      active: {
        name: "足球",
        cooldown: 16,
        short: "生成并踢出持久足球，球会移动 5 秒并减速至停止；停下前每次撞到敌方造成 100；球碰到大狗会沿碰撞方向再踢，下次释放前会先靠近球。",
        hud: "足球 5s"
      },
      passive: {
        name: "绊倒",
        cooldown: 30,
        short: "距离敌人很近时伸脚绊倒：150 伤害并停止 6 秒，丁丁为 8 秒；期间无法释放技能和被动。CD 40 秒。",
        hud: "绊倒 CD40s"
      }
    },
    {
      id: "chougei",
      name: "臭给",
      title: "颗秒",
      role: "衰减 · 烟雾",
      color: "#8de8d2",
      light: "#d4fff4",
      dark: "#1d7768",
      glow: "rgba(141, 232, 210, 0.2)",
      sprite: "assets/characters/chougei.webp",
      portrait: "assets/portraits/chougei.webp",
      summary: "子弹越早命中越痛；烟雾状态里让敌方技能直接掠过。",
      active: {
        name: "颗秒",
        cooldown: 12,
        short: "射出一颗初始 500 伤害的子弹，随飞行时间衰减，最低 100。",
        hud: "颗秒"
      },
      passive: {
        name: "烟雾共振中",
        cooldown: 25,
        short: "沿自身行进路线释放毒气烟雾，释放期间每 3.5 秒在当前位置生成一团毒雾，每团存在 3.5 秒；敌人经过减速并中毒；结束后开始 25 秒冷却。",
        hud: "烟雾共振中"
      }
    },
    {
      id: "xiaohai",
      name: "小孩",
      title: "CS大帅",
      role: "枪械 · 成长",
      color: "#ffb36b",
      light: "#ffe0b8",
      dark: "#9b4b0f",
      glow: "rgba(255, 179, 107, 0.22)",
      sprite: "assets/characters/xiaohai.webp",
      summary: "匕首与枪械随金钱升级，从手枪到 AK 再到大狙。",
      active: {
        name: ".d",
        cooldown: 8,
        short: "向前扔出匕首，基础 75 伤害；随枪械阶段降为 50 / 25。",
        hud: "匕首"
      },
      passive: {
        name: "CS大帅",
        cooldown: 10,
        short: "匕首命中 +100 金钱，每 200 升级武器：手枪 → AK → 大狙；枪械自动开火。",
        hud: "金钱升级枪械"
      }
    },
    {
      id: "zc",
      name: "ZC",
      title: "飞天大旋转",
      role: "突进 · 摔投",
      color: "#71e08c",
      light: "#c8ffd6",
      dark: "#157a36",
      glow: "rgba(113, 224, 140, 0.22)",
      sprite: "assets/characters/zc.png",
      summary: "锁定冲撞后抱摔对手；被攻击时有概率飞天旋转反击。",
      active: {
        name: "绿色性侵",
        cooldown: 13,
        short: "锁定 1 秒后 0.8 秒冲向对手，命中后双方停下，ZC 前后小幅度移动 3 次、每次 50 伤害；结束时将对手顶飞，对手 5 秒内由高速逐渐减速，期间撞墙每次 -12.5 生命。",
        hud: "锁1s → 冲撞 → 3次50"
      },
      passive: {
        name: "飞天大旋转",
        cooldown: 24,
        short: "被攻击时 50% 概率反击：锁定 1 秒后冲撞，抱起对手旋转 3 圈并甩飞；甩飞后 10 秒减速、主动 CD +2，甩飞瞬间高速移动并在 5 秒内衰减，期间撞墙每次 -25 生命。",
        hud: "受击50%旋转"
      }
    },
    {
      id: "zhaodiao",
      name: "赵吊",
      title: "赵吊肉丸",
      role: "分裂 · 增益",
      color: "#ff8d8d",
      light: "#ffd3d3",
      dark: "#9b2020",
      glow: "rgba(255, 141, 141, 0.22)",
      sprite: "assets/characters/zhaodiao.webp",
      summary: "肉丸碰壁分裂；连续命中会打响指获得随机增益。",
      active: {
        name: "赵吊肉丸",
        cooldown: 13,
        short: "向前发射一颗 200 伤害的大肉丸（肉色圆球），碰壁三次后分裂成两个 100 伤害小肉丸，分裂会刷新存在时间；小肉丸不会单独发射。",
        hud: "大肉丸 → 碰壁3次分裂"
      },
      passive: {
        name: "打响指",
        cooldown: 0,
        short: "累计命中 2 次播放打响指（身旁出现手的表情 3 秒）并获随机增益；累计 3 次让对手红温：红色滤镜 + 生气音效 + 技能 CD +3 + 伤害 +50%。",
        hud: "累计命中打响指"
      }
    },
    {
      id: "lutou",
      name: "鹿头",
      title: "超飞",
      role: "抱摔 · 偷取",
      color: "#7fd0ff",
      light: "#d1f0ff",
      dark: "#1a5f8f",
      glow: "rgba(127, 208, 255, 0.22)",
      sprite: "assets/characters/lutou.png",
      summary: "抱起对手超飞三次；碰撞时有概率偷走一个技能。",
      active: {
        name: "超飞",
        cooldown: 18,
        short: "锁定 1 秒后 0.8 秒冲向对手，命中抱起对手超飞 3 次（100 / 75 / 50），用大小变化表示；结束后对手下一次主动 CD +2 秒。",
        hud: "超飞3次"
      },
      passive: {
        name: "受着",
        cooldown: 60,
        short: "碰撞时 30% 概率随机偷走对手主动或被动并临时使用，头上冒出「受着」；20 秒后返还，对手被偷技能维持封印。",
        hud: "碰撞30%偷技能"
      }
    },
    {
      id: "zhubi",
      name: "铸币",
      title: "赊大师",
      role: "长枪 · 反制",
      color: "#d7c27a",
      light: "#fff3c3",
      dark: "#80651b",
      glow: "rgba(215, 194, 122, 0.22)",
      sprite: "assets/characters/zhubi.png",
      summary: "三步上篮肘飞对手；受击时有概率长矛反弹并进入林冲状态。",
      active: {
        name: "三步上篮",
        cooldown: 13,
        short: "锁定对手 0.5 秒后分三次向前移动；期间碰到对手则肘飞并造成 150 伤害、附加 4 秒减速；三次都没碰到则抛出篮球🏀，150 伤害。",
        hud: "三步上篮"
      },
      passive: {
        name: "上梁山去",
        cooldown: 30,
        short: "被投掷物或体术攻击时 30% 概率用长矛反弹，并进入「林冲」状态 6 秒：长枪在身旁，每 2 秒锁定对手并在 0.5 秒后冲过去长矛横斩 60 伤害；冷却 30 秒。",
        hud: "林冲反弹 30%"
      }
    },
    {
      id: "manba",
      name: "曼巴",
      title: "四班钢门",
      role: "防守 · 复活",
      color: "#ba9dff",
      light: "#e8ddff",
      dark: "#4f2e9b",
      glow: "rgba(186, 157, 255, 0.22)",
      sprite: "assets/characters/manba.png",
      summary: "开启防守反弹投掷物与体术；首次死亡后献祭对手血量复活。",
      active: {
        name: "四班钢门",
        cooldown: 10,
        short: "防守 6 秒：50% 反弹投掷物或弹开体术，反击成功一次后立即结束防守；未受伤则踢出 200 伤害足球。",
        hud: "防守6s"
      },
      passive: {
        name: "见背",
        cooldown: 0,
        short: "首次死亡 2 秒后复活，吸取对手剩余生命 10%，并刷新主动 CD。",
        hud: "一局一次复活"
      }
    },
    {
      id: "liangzi",
      name: "良子",
      title: "FGO",
      role: "乱入 · 远程",
      color: "#ff9ad5",
      light: "#ffd9f0",
      dark: "#a52d76",
      glow: "rgba(255, 154, 213, 0.22)",
      sprite: null,
      intrusion: true,
      summary: "乱入角色：给我去玩 FGO。",
      active: {
        name: "给我去玩FGO",
        cooldown: 11,
        short: "向前发射 FGO 光弹，命中造成 180 伤害并短暂减速。",
        hud: "FGO光弹"
      },
      passive: {
        name: "乱入",
        cooldown: 0,
        short: "乱入角色，不参加主界面开场合影。",
        hud: "乱入"
      }
    },
    {
      id: "supergun",
      name: "超级机枪射手",
      title: "大哥之力",
      role: "乱入 · 弹幕",
      color: "#8dff9d",
      light: "#d4ffda",
      dark: "#197a2c",
      glow: "rgba(141, 255, 157, 0.22)",
      sprite: "assets/characters/supergun.webp",
      portrait: null,
      intrusion: true,
      summary: "乱入角色：豌豆弹幕；受击后融合对手投掷物或体术。",
      active: {
        name: "大哥之力",
        cooldown: 3,
        short: "每 3 秒沿同一直线发射 4 颗 10 伤害绿色豌豆；每次 3% 概率开大，面对对手 20° 扇形在 3 秒内依次发射 100 颗，豌豆存在 2.5 秒；未开大概率 +2%。",
        hud: "豌豆 / 3%开大"
      },
      passive: {
        name: "元素融合",
        cooldown: 30,
        short: "受击后融合：投掷物伤害→豌豆替换为该投掷物（每个15伤害，保留效果）；体术伤害→替换为拳头弹体。开大后恢复豌豆；CD30秒。",
        hud: "受击融合 CD30s"
      }
    },
    {
      id: "shaoye",
      name: "少爷",
      title: "我嗓门不大",
      role: "光波 · 跳舞",
      color: "#c39bff",
      light: "#eeddff",
      dark: "#5f3a9e",
      glow: "rgba(195, 155, 255, 0.24)",
      sprite: null,
      summary: "放出慢速扩张的圆形光波；跳舞让附近对手大笑掉血。",
      active: {
        name: "我嗓门不大！",
        cooldown: 13,
        short: "少爷震动并放出圆形光波，光波缓慢向外扩张，持续 5 秒；对手碰到造成 150 伤害。",
        hud: "圆形光波"
      },
      passive: {
        name: "跳街舞",
        cooldown: 35,
        short: "自动跳舞 8 秒并停下；附近对手停下大笑，每 2 秒掉 75 血（大笑结束后不再减速）。",
        hud: "跳舞 8s"
      }
    },
    {
      id: "jizhang",
      name: "机长",
      title: "丸子肉",
      role: "投掷 · 领域",
      color: "#ff8a5c",
      light: "#ffd8c2",
      dark: "#a63b12",
      glow: "rgba(255, 138, 92, 0.24)",
      sprite: "assets/characters/jizhang.png",
      summary: "先扔丸子肉，六次后换成酸菜鱼；残血展开 KFC 领域投掷炸鸡。",
      active: {
        name: "丸子肉",
        cooldown: 12,
        short: "向前投出丸子肉，200 伤害；累计释放 6 次后替换为「酸菜鱼」：投出 🐟 150 伤害，并让对手减速 6 秒、技能 CD +1 秒。",
        hud: "丸子肉 → 酸菜鱼"
      },
      passive: {
        name: "KFC领域",
        cooldown: 0,
        short: "生命低于 500 时释放技能会展开黄色 KFC 领域 30 秒，每 2 秒投下 🍗；机长吃到回 75，对手吃到 -50 并累计，结束后按累计个数减速。此后每再损失 250 生命触发一次。",
        hud: "KFC 领域"
      }
    },
    {
      id: "shitou",
      name: "石头",
      title: "大臭鞋",
      role: "毒雾 · 召唤",
      color: "#b9a37a",
      light: "#f0e6c8",
      dark: "#6b5832",
      glow: "rgba(185, 163, 122, 0.24)",
      sprite: "assets/characters/shitou.png",
      summary: "扔出留下毒雾的臭鞋；召唤偶买噶撕咬对手。",
      active: {
        name: "大臭鞋",
        cooldown: 13,
        short: "向前扔出拖鞋🩴，轨迹留下持续 1 秒的毒雾；命中造成 200 伤害、5 秒减速和中毒（每 2.5 秒 -25）。",
        hud: "大臭鞋"
      },
      passive: {
        name: "偶买噶凶猛",
        cooldown: 35,
        short: "在身旁召唤 🐶 偶买噶，5 秒缓冲后在周围游荡；靠近双方任一角色时冲上去撕咬，目标停止 5 秒并每秒 -50，结束后偶买噶退场。",
        hud: "召唤偶买噶"
      }
    },
    {
      id: "chushi",
      name: "厨师",
      title: "篮球",
      role: "投掷 · 吸收",
      color: "#7fdca4",
      light: "#d6ffe4",
      dark: "#1f7a45",
      glow: "rgba(127, 220, 164, 0.24)",
      sprite: "assets/characters/chushi.png",
      summary: "投出会减速的篮球；吸收场上投掷物回血或强化下一次攻击。",
      active: {
        name: "篮球",
        cooldown: 12,
        short: "向前投出篮球🏀，200 伤害，飞行速度逐渐减慢但不停；命中时速度越高越可能让对手「腰间盘突出」（减速 6 秒、CD 略增）；释放时自身 40% 概率也中招。",
        hud: "篮球"
      },
      passive: {
        name: "不能浪费 / 三叉戟",
        cooldown: 30,
        short: "每 30 秒：若场上有存在超过 4 秒的投掷物，全部吸收并每个回复 100 生命；否则随机获得「回复 150 生命」或「下一次主动伤害 +50」。",
        hud: "不能浪费 / 三叉戟"
      }
    }
  ];

  const CHARACTER_MAP = new Map(CHARACTERS.map((character) => [character.id, character]));
  const BOSS_JIANG = {
    id: "boss_jiang",
    name: "蒋王博士",
    title: "优势在我",
    role: "首领 · 三阶段",
    color: "#ffcf66",
    light: "#fff3c3",
    dark: "#8a4b12",
    glow: "rgba(255, 207, 102, 0.25)",
    sprite: "assets/characters/boss_jiang.webp",
    portrait: null,
    summary: "驻守海峡后的首领，会出兵、召唤坦克与战舰。",
    active: {
      name: "出兵",
      cooldown: 8,
      short: "每次出兵按挑战者人数释放等量单位（1 人 1 个，最多 4 个）；召唤士兵 / 机枪兵 / 坦克，阶段越高兵种越强。",
      hud: "出兵"
    },
    passive: {
      name: "优势在我",
      cooldown: 0,
      short: "每损失三分之一生命进入下一阶段。",
      hud: "三阶段"
    }
  };
  CHARACTER_MAP.set(BOSS_JIANG.id, BOSS_JIANG);
  const bossState = {
    selected: "jiangwang",
    count: 1,
    selectActive: false,
    picks: ["jige", "rengzi", "chenjinguo", "xiaotou"],
    activeSlot: 0,
    playerIds: ["jige", "rengzi", "chenjinguo", "xiaotou"]
  };
  const MAPS = [
    {
      id: "playground",
      name: "操场",
      tag: "PLAYGROUND",
      desc: "红色跑道与看台，标准操场。",
      fieldTop: "#2f9e62",
      fieldMid: "#23854d",
      fieldBottom: "#17663a",
      grid: "rgba(224, 255, 232, 0.09)",
      accent: "#9dffc0",
      watermark: "操场"
    },
    {
      id: "classroom",
      name: "教室",
      tag: "CLASSROOM",
      desc: "黑板与课桌，安静的教室。",
      fieldTop: "#246e5d",
      fieldMid: "#195b4e",
      fieldBottom: "#10463d",
      grid: "rgba(226, 255, 239, 0.08)",
      accent: "#a8ffdb",
      watermark: "教室"
    },
    {
      id: "cafeteria",
      name: "食堂",
      tag: "CAFETERIA",
      desc: "餐桌与餐盘，热闹的食堂。",
      fieldTop: "#cd8d45",
      fieldMid: "#b57431",
      fieldBottom: "#8f531d",
      grid: "rgba(255, 244, 218, 0.09)",
      accent: "#ffe3a0",
      watermark: "食堂"
    },
    {
      id: "toilet",
      name: "厕所",
      tag: "TOILET",
      desc: "瓷砖与水管，湿漉漉的厕所。",
      fieldTop: "#4ab7c9",
      fieldMid: "#359aac",
      fieldBottom: "#21798b",
      grid: "rgba(229, 253, 255, 0.1)",
      accent: "#c8f8ff",
      watermark: "厕所"
    },
    {
      id: "classic",
      name: "经典",
      tag: "CLASSIC",
      desc: "经典蓝色擂台。",
      fieldTop: "#129ee9",
      fieldMid: "#0a89dc",
      fieldBottom: "#0572c5",
      grid: "rgba(226, 248, 255, 0.075)",
      accent: "#7ee0ff",
      watermark: "经典"
    },
    {
      id: "dorm",
      name: "宿舍",
      tag: "DORM",
      desc: "上下铺、书桌与行李箱，熄灯后的宿舍。",
      fieldTop: "#4a3f63",
      fieldMid: "#3a3150",
      fieldBottom: "#2a243b",
      grid: "rgba(255, 226, 186, 0.075)",
      accent: "#ffd9a8",
      watermark: "宿舍"
    }
  ];
  const MAP_MAP = new Map(MAPS.map((map) => [map.id, map]));
  MAP_MAP.set("kfc", {
    id: "kfc",
    name: "KFC",
    tag: "KFC",
    desc: "疯狂星期四的黄色领域。",
    fieldTop: "#f7c948",
    fieldMid: "#e8a317",
    fieldBottom: "#b87400",
    grid: "rgba(90, 50, 0, 0.09)",
    accent: "#fff3b0",
    watermark: "KFC"
  });
  const GALLERY_TYPES = {
    ranged: "投掷物类",
    melee: "体术"
  };
  const GALLERY_CHARACTER_TYPE = {
    jige: "ranged",
    rengzi: "ranged",
    chenjinguo: "melee",
    xiaotou: "melee",
    liujin: "ranged",
    dingding: "melee",
    laojiang: "ranged",
    darun: "ranged",
    dagou: "ranged",
    chougei: "ranged",
    xiaohai: "ranged",
    zc: "melee",
    zhaodiao: "ranged",
    lutou: "melee",
    zhubi: "melee",
    manba: "melee",
    liangzi: "ranged",
    supergun: "ranged",
    shaoye: "ranged",
    jizhang: "ranged",
    shitou: "ranged",
    chushi: "ranged"
  };
  const spriteImages = new Map();
  const spriteCanvases = new Map();
  let spritesReady = false;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const statusPill = document.getElementById("statusPill");
  const statusText = document.getElementById("statusText");
  const pauseBtn = document.getElementById("pauseBtn");
  const resetBtn = document.getElementById("resetBtn");
  const battleSpeedRange = document.getElementById("battleSpeedRange");
  const battleSpeedValue = document.getElementById("battleSpeedValue");
  const timeText = document.getElementById("timeText");
  const fpsText = document.getElementById("fpsText");
  const screens = Array.from(document.querySelectorAll(".screen"));
  const startBattleBtn = document.getElementById("startBattleBtn");
  const exitButton = document.getElementById("exitButton");
  const exitModal = document.getElementById("exitModal");
  const cancelExitBtn = document.getElementById("cancelExitBtn");
  const confirmExitBtn = document.getElementById("confirmExitBtn");
  const effectsToggle = document.getElementById("effectsToggle");
  const healthBarsToggle = document.getElementById("healthBarsToggle");
  const speedGroup = document.getElementById("speedGroup");
  const musicVolumeRange = document.getElementById("musicVolumeRange");
  const musicVolumeValue = document.getElementById("musicVolumeValue");
  const sfxVolumeRange = document.getElementById("sfxVolumeRange");
  const sfxVolumeValue = document.getElementById("sfxVolumeValue");
  const legacyToggle = document.getElementById("legacyToggle");
  const skipIntroToggle = document.getElementById("skipIntroToggle");
  const resetSettingsBtn = document.getElementById("resetSettingsBtn");
  const toast = document.getElementById("toast");
  const slotTabs = document.getElementById("slotTabs");
  const selectedSlots = document.getElementById("selectedSlots");
  const rosterGrid = document.getElementById("rosterGrid");
  const galleryFilters = document.getElementById("galleryFilters");
  const gallerySkillPanel = document.getElementById("gallerySkillPanel");
  const galleryPortrait = document.getElementById("galleryPortrait");
  const galleryDemoCanvas = document.getElementById("galleryDemoCanvas");
  const galleryDemoCtx = galleryDemoCanvas.getContext("2d", { alpha: false });
  const galleryDemoType = document.getElementById("galleryDemoType");
  const galleryDemoCaption = document.getElementById("galleryDemoCaption");
  const galleryStrip = document.getElementById("galleryStrip");
  const menuTitleTip = document.getElementById("menuTitleTip");
  const achievementList = document.getElementById("achievementList");
  const achievementToast = document.getElementById("achievementToast");
  const achievementToastName = document.getElementById("achievementToastName");
  const achievementToastDesc = document.getElementById("achievementToastDesc");
  const multiSizeGroup = document.getElementById("multiSizeGroup");
  const redSlots = document.getElementById("redSlots");
  const blueSlots = document.getElementById("blueSlots");
  const redTeamCount = document.getElementById("redTeamCount");
  const blueTeamCount = document.getElementById("blueTeamCount");
  const friendlyFireToggle = document.getElementById("friendlyFireToggle");
  const multiRoster = document.getElementById("multiRoster");
  const multiStartBtn = document.getElementById("multiStartBtn");
  const towerBest = document.getElementById("towerBest");
  const towerStartBtn = document.getElementById("towerStartBtn");
  const towerSaveNote = document.getElementById("towerSaveNote");
  const towerResetBtn = document.getElementById("towerResetBtn");
  const towerPathTrack = document.getElementById("towerPathTrack");
  const towerPathTitle = document.getElementById("towerPathTitle");
  const towerPathMessage = document.getElementById("towerPathMessage");
  const towerRoster = document.getElementById("towerRoster");
  const towerSelectTitle = document.getElementById("towerSelectTitle");
  const towerSelectStage = document.getElementById("towerSelectStage");
  const towerSelectedLabel = document.getElementById("towerSelectedLabel");
  const towerSelectDetail = document.getElementById("towerSelectDetail");
  const towerSelectPortrait = document.getElementById("towerSelectPortrait");
  const towerSelectSkills = document.getElementById("towerSelectSkills");
  const towerSelectedStartBtn = document.getElementById("towerSelectedStartBtn");
  const towerEnterCharacter = document.getElementById("towerEnterCharacter");
  const towerUpgradePath = document.getElementById("towerUpgradePath");
  const towerUpgradeTitle = document.getElementById("towerUpgradeTitle");
  const towerUpgradeCards = document.getElementById("towerUpgradeCards");
  const towerUpgradeChoiceLabel = document.getElementById("towerUpgradeChoiceLabel");
  const towerUpgradeStats = document.getElementById("towerUpgradeStats");
  const towerResultFloor = document.getElementById("towerResultFloor");
  const towerResultBest = document.getElementById("towerResultBest");
  const towerAgainBtn = document.getElementById("towerAgainBtn");
  const towerReturnBtn = document.getElementById("towerReturnBtn");
  const battleHud = document.getElementById("battleHud");
  const ninjaStage = document.getElementById("ninjaStage");
  const ninjaCanvas = document.getElementById("ninjaCanvas");
  const ninjaCtx = ninjaCanvas.getContext("2d", { alpha: false });
  const ninjaAvatarP1 = document.getElementById("ninjaAvatarP1");
  const ninjaAvatarP2 = document.getElementById("ninjaAvatarP2");
  const ninjaNameP1 = document.getElementById("ninjaNameP1");
  const ninjaNameP2 = document.getElementById("ninjaNameP2");
  const ninjaHealthP1 = document.getElementById("ninjaHealthP1");
  const ninjaHealthP2 = document.getElementById("ninjaHealthP2");
  const ninjaUltP1 = document.getElementById("ninjaUltP1");
  const ninjaUltP2 = document.getElementById("ninjaUltP2");
  const ninjaJoystick = document.getElementById("ninjaJoystick");
  const ninjaJoystickKnob = document.getElementById("ninjaJoystickKnob");
  const ninjaAttackBtn = document.getElementById("ninjaAttackBtn");
  const ninjaSubBtn = document.getElementById("ninjaSubBtn");
  const ninjaUltBtn = document.getElementById("ninjaUltBtn");
  const ninjaSkillOneBtn = document.getElementById("ninjaSkillOneBtn");
  const ninjaSkillTwoBtn = document.getElementById("ninjaSkillTwoBtn");
  const ninjaSkillOneLabel = document.getElementById("ninjaSkillOneLabel");
  const ninjaSkillTwoLabel = document.getElementById("ninjaSkillTwoLabel");
  const ninjaRankFight = document.getElementById("ninjaRankFight");
  const ninjaRosterList = document.getElementById("ninjaRosterList");
  const ninjaRosterDetail = document.getElementById("ninjaRosterDetail");
  const ninjaRosterStart = document.getElementById("ninjaRosterStart");
  const battleTitle = document.getElementById("battleTitle");
  const battleCountdown = document.getElementById("battleCountdown");
  const bossHud = document.getElementById("bossHud");
  const bossHudStars = document.getElementById("bossHudStars");
  const bossHudHpText = document.getElementById("bossHudHpText");
  const bossHudFill = document.getElementById("bossHudFill");
  const battleRules = document.getElementById("battleRules");
  const towerStatsPanel = document.getElementById("towerStatsPanel");
  const legendP1 = document.getElementById("legendP1");
  const legendP2 = document.getElementById("legendP2");
  const battleResult = document.getElementById("battleResult");
  const resultImage = document.getElementById("resultImage");
  const resultBall = document.getElementById("resultBall");
  const resultTitle = document.getElementById("resultTitle");
  const resultSubtitle = document.getElementById("resultSubtitle");
  const resultBet = document.getElementById("resultBet");
  const replayBtn = document.getElementById("replayBtn");
  const reselectBtn = document.getElementById("reselectBtn");
  const returnMenuBtn = document.getElementById("returnMenuBtn");
  const introOverlay = document.getElementById("introOverlay");
  const introTitle = document.getElementById("introTitle");
  const introGroup = document.getElementById("introGroup");
  const introGroupLeft = document.getElementById("introGroupLeft");
  const introGroupRight = document.getElementById("introGroupRight");
  const introBeat = document.getElementById("introBeat");
  const introG304 = document.getElementById("introG304");
  const introBig = document.getElementById("introBig");
  const introClick = document.getElementById("introClick");
  const introFlash = document.getElementById("introFlash");
  const introImpact = document.getElementById("introImpact");
  const menuTitle = document.getElementById("menuTitle");
  const menuMiniP1 = document.getElementById("menuMiniP1");
  const menuMiniP2 = document.getElementById("menuMiniP2");
  const menuArtCaption = document.getElementById("menuArtCaption");
  const modeGrid = document.querySelector(".mode-grid");
  const bossGrid = document.getElementById("bossGrid");
  const bossStartBtn = document.getElementById("bossStartBtn");
  const bossSelectSlots = document.getElementById("bossSelectSlots");
  const bossSelectRoster = document.getElementById("bossSelectRoster");
  const bossSelectStartBtn = document.getElementById("bossSelectStartBtn");
  const bossSelectMeta = document.getElementById("bossSelectMeta");
  const modeModal = document.getElementById("modeModal");
  const modeModalTitle = document.getElementById("modeModalTitle");
  const modeModalText = document.getElementById("modeModalText");
  const modeModalClose = document.getElementById("modeModalClose");
  const battleScreen = document.querySelector('.screen[data-screen="battle"]');
  const setupP1 = document.getElementById("setupP1");
  const setupP2 = document.getElementById("setupP2");
  const setupVs = document.getElementById("setupVs");
  const mapRoll = document.getElementById("mapRoll");
  const mapRollLabel = document.getElementById("mapRollLabel");
  const mapRollName = document.getElementById("mapRollName");
  const mapRollDesc = document.getElementById("mapRollDesc");
  const setupStatus = document.getElementById("setupStatus");
  const battleEntryOverlay = document.getElementById("battleEntryOverlay");
  const sceneTransition = document.getElementById("sceneTransition");
  const battleEntryFlash = document.getElementById("battleEntryFlash");
  const battleEntryCountdown = document.getElementById("battleEntryCountdown");
  const battleEntryMap = document.getElementById("battleEntryMap");
  const mapReadout = document.getElementById("mapReadout");
  const bettingBar = document.getElementById("bettingBar");
  const bettingOptions = document.getElementById("bettingOptions");
  const betP1 = document.getElementById("betP1");
  const betP2 = document.getElementById("betP2");
  const bettingCoins = document.getElementById("bettingCoins");
  const bettingStatus = document.getElementById("bettingStatus");
  const menuCoins = document.getElementById("menuCoins");
  const bgmSwitch = document.getElementById("bgmSwitch");
  const bgmVolume = document.getElementById("bgmVolume");
  const bgmMini = document.getElementById("bgmMini");
  const bgmMiniTitle = document.getElementById("bgmMiniTitle");
  const bgmPrevBtn = document.getElementById("bgmPrevBtn");
  const bgmNextBtn = document.getElementById("bgmNextBtn");
  const bgmStopBtn = document.getElementById("bgmStopBtn");
  const updateNoticeBtn = document.getElementById("updateNoticeBtn");
  const shopButton = document.getElementById("shopButton");
  const infoModal = document.getElementById("infoModal");
  const infoEyebrow = document.getElementById("infoEyebrow");
  const infoTitle = document.getElementById("infoTitle");
  const infoBody = document.getElementById("infoBody");
  const infoClose = document.getElementById("infoClose");
  const towerExitModal = document.getElementById("towerExitModal");
  const towerExitCancelBtn = document.getElementById("towerExitCancelBtn");
  const towerExitConfirmBtn = document.getElementById("towerExitConfirmBtn");

  const SETTINGS_KEY = "g304-arena-settings-v2";
  const SELECTION_KEY = "g304-arena-selection-v2";
  const BET_KEY = "g304-arena-bet-coins-v1";
  const SHOP_KEY = "g304-shop-skin-v1";
  const MENU_TRACK_KEY = "g304-arena-menu-track-v1";
  const MENU_VOLUME_KEY = "g304-arena-menu-volume-v1";
  const SPEED_OPTIONS = [0.8, 1, 1.2];
  const DEFAULT_SETTINGS = {
    effects: true,
    healthBars: true,
    speed: 1,
    musicVolume: 1,
    sfxVolume: 1,
    legacyProjectiles: false,
    skipIntro: false
  };
  const settings = { ...DEFAULT_SETTINGS };

  const selectState = {
    activeSlot: 1,
    picks: { 1: "jige", 2: "rengzi" }
  };

  const game = {
    fighters: [],
    projectiles: [],
    drains: [],
    airdrops: [],
    smokePools: [],
    soldiers: [],
    footballs: [],
    lightWaves: [],
    dogs: [],
    chickens: [],
    straits: [],
    scheduledActions: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    banners: [],
    map: MAP_MAP.get("classic"),
    mode: "single",
    teamSize: 1,
    speed: 1,
    friendlyFire: false,
    teams: { red: [], blue: [] },
    winnerTeam: null,
    endCuePlayed: false,
    bossResultMusicPlayed: false,
    elapsed: 0,
    paused: false,
    over: false,
    winner: null,
    resultTimer: 0,
    resultShown: false,
    timeLimitReached: false,
    preludeActive: false,
    started: false,
    betPick: null,
    betSettled: false,
    playgroundSweepCooldown: 0,
    playgroundSweepArmed: true,
    mapEasterCooldown: 0,
    autoCast: true,
    fps: 0,
    boss: null
  };
  const betState = {
    coins: 0,
    pick: null,
    settled: false,
    won: false
  };
  const SHOP_ITEMS = [
    { id: "default", name: "默认暗金", cost: 0, colors: ["#65d7ff", "#ffd166"] },
    { id: "crimson", name: "赤红应援", cost: 100, colors: ["#ff7b7b", "#ffd166"] },
    { id: "azure", name: "深蓝应援", cost: 100, colors: ["#6ea8ff", "#8df0ff"] },
    { id: "gold", name: "黄金冠军", cost: 150, colors: ["#ffe08a", "#fff3b0"] }
  ];
  const shopState = {
    skin: "default"
  };

  const NINJA_MAX_HP = 3400000;
  const NINJA_MAX_ULT = 4;
  const NINJA_X_LIMIT = 5;
  const NINJA_Z_LIMIT = 2;
  const NINJA_VIEW_UNITS = 6;
  const NINJA_MOVE_SPEED = 3.4;
  const NINJA_ROSTER = {
    jige: {
      summary: "鸡哥 · 反制与抓取。普攻五段可积累强化节奏，技能命中后获得奥义点。",
      skill1: { name: "大鼻孔动", cd: 7, desc: "向前吸气，把对手拖向自己，随后喷出鼻息击退并造成伤害。" },
      skill2: { name: "受着呗", cd: 9, desc: "短暂摆出反制姿态；期间被攻击会吃掉这次攻击并反击。" },
      ultimate: { name: "扔鸡丁狗 · 联合出击", desc: "消耗 4 点奥义，召出鸡哥与丁丁的联合攻击，多段轰炸全场。" },
      combo: ["平推", "侧踢", "头撞", "抓取", "击飞"]
    },
    dingding: {
      summary: "丁丁 · 重量与爆发。普攻五段，技能带位移、治疗和强化状态。",
      skill1: { name: "胃袋冲撞", cd: 8, desc: "向前冲撞抓取，命中后把对手甩出并造成高额伤害。" },
      skill2: { name: "我要减肥", cd: 10, desc: "回复生命并进入 5 秒强化状态，下一轮普攻伤害提高。" },
      ultimate: { name: "火力支援", desc: "消耗 4 点奥义，呼叫连续炮火覆盖对手所在区域。" },
      combo: ["直拳", "摆拳", "胃袋撞", "抱摔", "砸地"]
    }
  };
  let ninjaProjectOverride = null;
  const ninjaSceneCache = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    ready: false
  };
  const ninjaState = {
    active: false,
    player: null,
    enemy: null,
    keys: new Set(),
    joyX: 0,
    joyZ: 0,
    hitFlash: 0,
    dummyReset: 0,
    playerReset: 0,
    particles: [],
    lastTime: 0,
    hintTimer: 0,
    cameraX: 0,
    cameraTargetX: 0,
    selectedId: "jige",
    effects: [],
    ultOwner: null
  };
  const galleryState = {
    filter: "all",
    selectedId: "jige",
    demoKind: "active",
    demoStart: 0,
    demoRaf: 0,
    demoCharacterId: null
  };
  const ACHIEVEMENT_STORAGE_KEY = "g304-achievements-v1";
  const GALLERY_VIEWED_KEY = "g304-gallery-viewed-v1";
  const ACHIEVEMENT_GILDED_KEY = "g304-achievement-gilded-v1";
  const ACHIEVEMENT_STATS_KEY = "g304-achievement-stats-v1";
  const ACHIEVEMENTS = [
    {
      id: "first_open",
      name: "开始吧，大乱斗！",
      desc: "哇塞！你第一次打开了我的游戏！感谢你来玩！"
    },
    {
      id: "match_done",
      name: "胜负已分！",
      desc: "完成任意一场对局。"
    },
    {
      id: "legacy_done",
      name: "返璞归真",
      desc: "在旧版逻辑开启的情况下完成任意一场对局。"
    },
    {
      id: "title_click",
      name: "你知道吗……",
      desc: "点击主界面的标题并与他互动。"
    },
    {
      id: "gallery_all",
      name: "开了！",
      desc: "进入G304花名册并查看了每一名角色。"
    },
    {
      id: "veteran",
      name: "资深玩家",
      desc: "累计对局次数达到 100。"
    },
    {
      id: "multi_done",
      name: "一起大乱斗！",
      desc: "完成一次任意人数的多人模式对局。"
    },
    {
      id: "friendly_10",
      name: "不是怎么老被炸呀！",
      desc: "多人模式在开启友伤的情况下造成累计 10 次友伤。"
    },
    {
      id: "last_stand",
      name: "我还能蒸！",
      desc: "多人模式下任意一方在只剩一人的情况下击败对方队伍（大于等于 2 人）并获得胜利。"
    },
    {
      id: "ninja",
      name: "火之意志",
      desc: "打开火影单挑模式并进入训练场。"
    },
    {
      id: "boss_win",
      name: "苦行东南山",
      desc: "在任意人数下击败一次蒋王博士。（镀层：没有人员倒下的情况下击败蒋王博士）"
    },
    {
      id: "boss_3star",
      name: "优势在我",
      desc: "以三星评价通关蒋王博士 boss 战。"
    },
    {
      id: "notice_30",
      name: "你很认真嘛……",
      desc: "在更新公告界面停留 30 秒。"
    },
    {
      id: "low_hp_win",
      name: "比白面能蒸",
      desc: "1v1 模式下任意一方在小于 150 血的情况下击败对方。"
    },
    {
      id: "jige_passive",
      name: "味还中！",
      desc: "使用鸡哥在受到致命伤害时触发被动技能。"
    },
    {
      id: "xiaotou_max",
      name: "我直接打你！",
      desc: "使用肖头在被动残血增伤叠满的情况下击败对手。"
    },
    {
      id: "tower_done",
      name: "爬塔之路",
      desc: "完成并结算一局爬塔挑战。"
    },
    {
      id: "tower_10",
      name: "爬塔新秀",
      desc: "爬塔挑战累计通过 10 层。"
    },
    {
      id: "tower_30",
      name: "资深爬塔",
      desc: "爬塔挑战累计通过 30 层。"
    },
    {
      id: "tower_100",
      name: "爬塔大师",
      desc: "爬塔挑战累计通过 100 层。"
    }
  ];
  const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((item) => [item.id, item]));
  const achievementState = {
    unlocked: loadAchievementUnlocks(),
    viewed: loadGalleryViewed(),
    gilded: loadAchievementGilded(),
    stats: loadAchievementStats(),
    toastTimer: 0
  };
  let updateNoticeOpen = false;
  let updateNoticeTimer = 0;

  function loadAchievementUnlocks() {
    try {
      const raw = window.localStorage.getItem(ACHIEVEMENT_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function saveAchievementUnlocks() {
    try {
      window.localStorage.setItem(ACHIEVEMENT_STORAGE_KEY, JSON.stringify(achievementState.unlocked));
    } catch (error) {
      // ignore storage errors
    }
  }

  function loadGalleryViewed() {
    try {
      const raw = window.localStorage.getItem(GALLERY_VIEWED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed.filter((id) => CHARACTER_MAP.has(id)) : []);
    } catch (error) {
      return new Set();
    }
  }

  function saveGalleryViewed() {
    try {
      window.localStorage.setItem(GALLERY_VIEWED_KEY, JSON.stringify([...achievementState.viewed]));
    } catch (error) {
      // ignore storage errors
    }
  }

  function loadAchievementGilded() {
    try {
      const raw = window.localStorage.getItem(ACHIEVEMENT_GILDED_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function saveAchievementGilded() {
    try {
      window.localStorage.setItem(ACHIEVEMENT_GILDED_KEY, JSON.stringify(achievementState.gilded));
    } catch (error) {
      // ignore storage errors
    }
  }

  function loadAchievementStats() {
    try {
      const raw = window.localStorage.getItem(ACHIEVEMENT_STATS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        matches: Math.max(0, Number(parsed.matches) || 0),
        friendly: Math.max(0, Number(parsed.friendly) || 0),
        towerFloors: Math.max(0, Number(parsed.towerFloors) || 0)
      };
    } catch (error) {
      return { matches: 0, friendly: 0, towerFloors: 0 };
    }
  }

  function saveAchievementStats() {
    try {
      window.localStorage.setItem(ACHIEVEMENT_STATS_KEY, JSON.stringify(achievementState.stats));
    } catch (error) {
      // ignore storage errors
    }
  }

  function bumpAchievementStat(key, amount = 1) {
    if (!key) {
      return;
    }
    achievementState.stats[key] = Math.max(0, (achievementState.stats[key] || 0) + amount);
    saveAchievementStats();
    if (key === "matches" && achievementState.stats.matches >= 100) {
      unlockAchievement("veteran");
    }
    if (key === "friendly" && achievementState.stats.friendly >= 10) {
      unlockAchievement("friendly_10");
    }
    if (key === "towerFloors") {
      if (achievementState.stats.towerFloors >= 10) {
        unlockAchievement("tower_10");
      }
      if (achievementState.stats.towerFloors >= 30) {
        unlockAchievement("tower_30");
      }
      if (achievementState.stats.towerFloors >= 100) {
        unlockAchievement("tower_100");
      }
    }
  }

  function gildAchievement(id) {
    const achievement = ACHIEVEMENT_MAP.get(id);
    if (!achievement) {
      return false;
    }
    const wasUnlocked = Boolean(achievementState.unlocked[id]);
    if (!wasUnlocked) {
      unlockAchievement(id);
    }
    if (achievementState.gilded[id]) {
      return false;
    }
    achievementState.gilded[id] = Date.now();
    saveAchievementGilded();
    if (activeScreen === "achievements") {
      renderAchievements();
    }
    if (wasUnlocked) {
      showAchievementToast(achievement);
    }
    return true;
  }

  function formatAchievementTime(timestamp) {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function unlockAchievement(id) {
    const achievement = ACHIEVEMENT_MAP.get(id);
    if (!achievement || achievementState.unlocked[id]) {
      return false;
    }
    achievementState.unlocked[id] = Date.now();
    saveAchievementUnlocks();
    if (activeScreen === "achievements") {
      renderAchievements();
    }
    showAchievementToast(achievement);
    playOneShot("开始.ogg", 0.9);
    return true;
  }

  function showAchievementToast(achievement) {
    if (!achievementToast) {
      return;
    }
    achievementToastName.textContent = achievement.name;
    achievementToastDesc.textContent = achievement.desc;
    achievementToast.classList.add("is-visible");
    window.clearTimeout(achievementState.toastTimer);
    achievementState.toastTimer = window.setTimeout(() => {
      achievementToast.classList.remove("is-visible");
    }, 4200);
  }

  function renderAchievements() {
    if (!achievementList) {
      return;
    }
    achievementList.innerHTML = ACHIEVEMENTS.map((achievement) => {
      const unlockedAt = achievementState.unlocked[achievement.id];
      const gildedAt = achievementState.gilded[achievement.id];
      return `
        <article class="achievement-row ${unlockedAt ? "is-unlocked" : ""}">
          <div class="achievement-copy">
            <b class="achievement-name">${escapeHtml(achievement.name)}${gildedAt ? '<span class="achievement-gilded">镀层</span>' : ""}</b>
            <p class="achievement-desc">${escapeHtml(achievement.desc)}</p>
          </div>
          <div class="achievement-state">
            <b>${unlockedAt ? "已解锁" : "未解锁"}</b>
            <time>${unlockedAt ? formatAchievementTime(unlockedAt) : "达成条件后解锁"}</time>
            ${gildedAt ? `<time class="achievement-gilded-time">镀层 ${formatAchievementTime(gildedAt)}</time>` : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  function markGalleryViewed(id) {
    if (!CHARACTER_MAP.has(id) || achievementState.viewed.has(id)) {
      return;
    }
    achievementState.viewed.add(id);
    saveGalleryViewed();
    if (achievementState.viewed.size >= CHARACTERS.length) {
      unlockAchievement("gallery_all");
    }
  }

  function onMatchFinished() {
    bumpAchievementStat("matches");
    unlockAchievement("match_done");
    if (settings.legacyProjectiles) {
      unlockAchievement("legacy_done");
    }
    if (game.mode === "multi") {
      unlockAchievement("multi_done");
      if (game.winnerTeam) {
        const teamSize = teamFighters(game.winnerTeam).length;
        const aliveCount = livingTeamFighters(game.winnerTeam).length;
        if (teamSize >= 2 && aliveCount === 1) {
          unlockAchievement("last_stand");
        }
      }
    }
    if (game.mode === "single" && game.winner && game.winner.hp < 150) {
      unlockAchievement("low_hp_win");
    }
    if (game.mode === "boss" && game.winnerTeam === "red") {
      unlockAchievement("boss_win");
      const allAlive = teamFighters("red").every((fighter) => fighter.hp > 0);
      if (allAlive) {
        gildAchievement("boss_win");
      }
      const stars = game.elapsed <= 120 ? 3 : game.elapsed <= 150 ? 2 : game.elapsed <= 210 ? 1 : 0;
      if (stars === 3) {
        unlockAchievement("boss_3star");
      }
    }
    if (game.winner && game.winner.char.id === "xiaotou" && (game.winner.lowHpStacks || 0) >= 4) {
      unlockAchievement("xiaotou_max");
    }
  }
  const MULTI_DEFAULT_RED = ["jige", "rengzi", "liujin", "chougei"];
  const MULTI_DEFAULT_BLUE = ["chenjinguo", "xiaotou", "dingding", "darun"];
  const multiState = {
    size: 2,
    friendlyFire: false,
    activeTeam: "red",
    activeSlot: 0,
    teams: { red: [], blue: [] }
  };
  const TOWER_BEST_KEY = "g304-tower-best-v1";
  const TOWER_RUN_KEY = "g304-tower-run-v1";
  const TOWER_BALL_COLORS = [
    { name: "红球", color: "#ff6b6b", light: "#ffc0b8", dark: "#9b2525", glow: "rgba(255, 107, 107, 0.34)" },
    { name: "橙球", color: "#ff9f43", light: "#ffe0a6", dark: "#a95412", glow: "rgba(255, 159, 67, 0.34)" },
    { name: "绿球", color: "#6ee7a0", light: "#c9ffdf", dark: "#1f8c52", glow: "rgba(110, 231, 160, 0.34)" },
    { name: "蓝球", color: "#65b8ff", light: "#c7e8ff", dark: "#1c5fa8", glow: "rgba(101, 184, 255, 0.34)" },
    { name: "紫球", color: "#b98cff", light: "#e6d5ff", dark: "#6436a8", glow: "rgba(185, 140, 255, 0.34)" },
    { name: "粉球", color: "#ff87c8", light: "#ffd6eb", dark: "#a52d70", glow: "rgba(255, 135, 200, 0.34)" },
    { name: "黄球", color: "#f5d85c", light: "#fff5bd", dark: "#a88b12", glow: "rgba(245, 216, 92, 0.34)" }
  ];
  const TOWER_UPGRADES = {
    hp: {
      name: "生命强化",
      icon: "♥",
      desc: "生命上限 +180，进入下一层时按新上限补满。",
      tag: "最大生命"
    },
    cdPercent: {
      name: "技能加速",
      icon: "⟳",
      desc: "主动与被动技能冷却缩短 8%。",
      tag: "冷却百分比"
    },
    cdFlat: {
      name: "冷却压缩",
      icon: "⏱",
      desc: "主动与被动技能冷却再减少 0.6 秒。",
      tag: "固定冷却"
    },
    duration: {
      name: "余韵延长",
      icon: "∞",
      desc: "对敌人施加的控制与负面效果持续时间 +15%。",
      tag: "持续时间"
    },
    speed: {
      name: "轻盈步伐",
      icon: "➜",
      desc: "移动速度 +8%，更容易走位与追击。",
      tag: "移动速度"
    }
  };
  const towerState = {
    best: 0,
    runActive: false,
    floor: 1,
    playerId: null,
    enemies: [],
    pendingUpgrade: false,
    choices: [],
    savedRun: null,
    selectedId: null,
    buffs: {
      hp: 0,
      cdPercent: 0,
      cdFlat: 0,
      duration: 0,
      speed: 0
    }
  };
  const battleCamera = {
    x: DESKTOP_WORLD.width / 2,
    y: DESKTOP_WORLD.height / 2,
    scale: 1,
    targetX: DESKTOP_WORLD.width / 2,
    targetY: DESKTOP_WORLD.height / 2,
    targetScale: 1
  };
  let setupTimers = [];
  let entryTimers = [];
  let sceneTransitionTimer = null;
  let sceneTransitionCleanupTimer = null;
  let towerPathTimer = null;
  let towerUpgradeMarkerTimer = null;
  let towerUpgradeCommitTimer = null;
  let towerSelectEnterTimers = [];
  let mapCycleTimer = null;
  let pendingMap = null;
  let galleryDrag = null;
  let suppressGalleryClick = false;
  let gallerySwipe = null;

  let activeScreen = "intro";
  let lastFrame = performance.now();
  let accumulator = 0;
  let lastHudUpdate = 0;
  let toastTimer = 0;
  let introComplete = false;
  let introLeaving = false;
  let introReady = false;
  let introTimers = [];
  let introMenuAnimation = null;
  const BGM_BPM = 100;
  const BGM_BEAT = 60 / BGM_BPM;
  const audioState = {
    ctx: null,
    master: null,
    noise: null,
    scheduler: null,
    step: 0,
    nextTime: 0,
    running: false
  };
  const MUSIC_FILES = {
    menu: [
      "主界面音乐1.mp3",
      "主界面音乐2.mp3"
    ],
    gallery: ["图鉴音乐.mp3"],
    select: ["选择角色音乐.mp3"],
    battle: [
      "战斗音乐1.mp3",
      "战斗音乐2.mp3",
      "战斗音乐3.mp3",
      "战斗bgm5.mp3",
      "战斗bgm6.mp3",
      "战斗bgm610.mp3",
      "战斗bgm7.mp3",
      "战斗bgm8.mp3",
      "战斗bgm9.mp3"
    ],
    boss: ["蒋王博士boss战.mp3"],
    countdown: [
      "战斗开始/倒计时-fnf.mp3",
      "战斗开始/倒计时-任天堂大乱斗.mp3",
      "战斗开始/倒计时-火影.mp3",
      "战斗开始/倒计时-茶杯头.mp3"
    ]
  };
  const BOSS_VICTORY_AUDIO = "boss战胜利.mp3";
  const COUNTDOWN_FALLBACK = {
    "战斗开始/倒计时-fnf.mp3": 3.482993,
    "战斗开始/倒计时-任天堂大乱斗.mp3": 5.17805,
    "战斗开始/倒计时-火影.mp3": 5.712109,
    "战斗开始/倒计时-茶杯头.mp3": 4.667211
  };
  const PREBATTLE_AUDIO = ["战斗开始前1-1.mp3", "战斗开始前2-1.mp3"];
  const BATTLE_END_AUDIO = ["战斗结束1-1.mp3", "战斗结束2-1.mp3"];
  const FRIENDLY_FIRE_AUDIO = "老被炸.mp3";
  const musicState = {
    audio: null,
    key: null,
    menuIndex: 0,
    pending: null,
    unlocked: false,
    countdownAudio: null,
    countdownDurations: {},
    countdownFile: null,
    baseVolume: 0.42,
    countdownBaseVolume: 0.92,
    menuVolume: "high"
  };
  const audioCueState = {
    prebattle: null,
    end: null,
    friendlyCount: 0,
    bellCount: 0,
    countdownBeepCount: 0
  };
  let prebattleAudio = null;
  let prebattleStartedAt = 0;
  let bossIntroAudio = null;
  let bossIntroStartedAt = 0;
  let countdownBoostContext = null;

  musicState.menuIndex = Math.floor(Math.random() * MUSIC_FILES.menu.length);
  try {
    const savedVolume = window.localStorage.getItem(MENU_VOLUME_KEY);
    if (savedVolume === "low" || savedVolume === "high") {
      musicState.menuVolume = savedVolume;
    }
  } catch (error) {
    // Keep the default high volume.
  }

  function menuVolumeValue() {
    return musicState.menuVolume === "low" ? 0.38 : 0.85;
  }

  function menuTrackGain(file) {
    return String(file).includes("主界面音乐1") ? 0.72 : 1;
  }

  function musicMaster() {
    return clamp(settings.musicVolume, 0, 1);
  }

  function sfxMaster() {
    return clamp(settings.sfxVolume, 0, 1);
  }

  function applyAudioVolumes() {
    if (musicState.audio) {
      musicState.audio.volume = clamp(musicState.baseVolume * musicMaster(), 0, 1);
    }
    if (musicState.countdownAudio) {
      musicState.countdownAudio.volume = clamp(musicState.countdownBaseVolume * sfxMaster(), 0, 1);
    }
    if (prebattleAudio) {
      prebattleAudio.volume = sfxMaster();
    }
  }

  function musicPath(file) {
    return `音频/${file}`;
  }

  function setMusicLabel() {
    bgmSwitch.textContent = `♪ BGM ${musicState.menuIndex + 1}/${MUSIC_FILES.menu.length}`;
    bgmVolume.textContent = `音量 ${musicState.menuVolume === "low" ? "低" : "高"}`;
    if (bgmMiniTitle) {
      bgmMiniTitle.textContent = MUSIC_FILES.menu[musicState.menuIndex].replace(/\.mp3$/i, "");
    }
  }

  function changeMenuTrack(delta) {
    musicState.menuIndex = (musicState.menuIndex + delta + MUSIC_FILES.menu.length) % MUSIC_FILES.menu.length;
    try {
      window.localStorage.setItem(MENU_TRACK_KEY, String(musicState.menuIndex));
    } catch (error) {
      // Optional persistence.
    }
    setMusicLabel();
    if (activeScreen === "menu" || activeScreen === "intro" || activeScreen === "settings") {
      playMenuMusic();
    }
  }

  function stopMenuMusic() {
    stopMusic(true);
    audioState.running = false;
  }

  function stopMusic(immediate = true) {
    if (musicState.audio) {
      const old = musicState.audio;
      musicState.audio = null;
      musicState.key = null;
      if (immediate) {
        old.pause();
        old.currentTime = 0;
      } else {
        let volume = old.volume;
        const timer = window.setInterval(() => {
          volume = Math.max(0, volume - 0.08);
          old.volume = volume;
          if (volume <= 0) {
            window.clearInterval(timer);
            old.pause();
          }
        }, 24);
      }
    }
    if (musicState.countdownAudio) {
      musicState.countdownAudio.pause();
      musicState.countdownAudio = null;
    }
  }

  function playMusicTrack(category, file, volume = 0.42) {
    const key = `${category}:${file}`;
    if (musicState.key === key && musicState.audio) {
      return musicState.audio;
    }
    stopMusic(true);
    const audio = new Audio(musicPath(file));
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = clamp(volume * musicMaster(), 0, 1);
    musicState.baseVolume = volume;
    musicState.audio = audio;
    musicState.key = key;
    musicState.pending = { category, file, volume };
    const playResult = audio.play();
    if (playResult && typeof playResult.then === "function") {
      playResult.then(() => {
        musicState.pending = null;
        audioState.running = true;
      }).catch(() => {
        // Browsers keep audio suspended until a user gesture.
      });
    } else {
      musicState.pending = null;
      audioState.running = true;
    }
    return audio;
  }

  function playMenuMusic() {
    const file = MUSIC_FILES.menu[musicState.menuIndex];
    playMusicTrack("menu", file, menuVolumeValue() * menuTrackGain(file));
  }

  function syncScreenMusic(name) {
    if (name === "menu" || name === "settings" || name === "modes" || name === "exit"
      || name === "tower" || name === "tower-upgrade" || name === "tower-result"
      || name === "ninja-hub" || name === "ninja-rank" || name === "ninja-roster") {
      playMenuMusic();
      return;
    }
    if (name === "gallery") {
      playMusicTrack("gallery", MUSIC_FILES.gallery[0], 0.36);
      return;
    }
    if (name === "select" || name === "battle-setup" || name === "tower-select" || name === "tower-path") {
      playMusicTrack("select", MUSIC_FILES.select[0], 0.38);
      return;
    }
    if (name === "battle" || name === "ninja") {
      return;
    }
    if (name === "intro") {
      playMenuMusic();
    }
  }

  function playCountdownMusic() {
    if (musicState.countdownAudio) {
      musicState.countdownAudio.pause();
      musicState.countdownAudio.currentTime = 0;
    }
    const file = MUSIC_FILES.countdown[Math.floor(Math.random() * MUSIC_FILES.countdown.length)];
    const duration = musicState.countdownDurations[file] || COUNTDOWN_FALLBACK[file] || 4.2;
    musicState.countdownFile = file;
    const audio = new Audio(musicPath(file));
    audio.preload = "auto";
    musicState.countdownBaseVolume = file.includes("茶杯头") ? 1 : 0.92;
    audio.volume = clamp(musicState.countdownBaseVolume * sfxMaster(), 0, 1);
    if (file.includes("茶杯头")) {
      const boostContext = getCountdownBoostContext();
      if (boostContext) {
        try {
          const source = boostContext.createMediaElementSource(audio);
          const gain = boostContext.createGain();
          gain.gain.value = 2.8;
          source.connect(gain);
          gain.connect(boostContext.destination);
        } catch (error) {
          // Fall back to the element's normal volume if Web Audio routing is unavailable.
        }
      }
    }
    musicState.countdownAudio = audio;
    const playResult = audio.play();
    if (playResult && typeof playResult.then === "function") {
      playResult.catch(() => {});
    }
    return { audio, duration };
  }

  function preloadCountdownDurations() {
    MUSIC_FILES.countdown.forEach((file) => {
      const audio = new Audio(musicPath(file));
      audio.preload = "metadata";
      audio.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(audio.duration) && audio.duration > 1) {
          musicState.countdownDurations[file] = audio.duration;
        }
      }, { once: true });
    });
  }

  function getCountdownBoostContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) {
      return null;
    }
    try {
      if (!countdownBoostContext) {
        countdownBoostContext = new AudioCtor();
      }
      if (countdownBoostContext.state === "suspended") {
        countdownBoostContext.resume().catch(() => {});
      }
      return countdownBoostContext;
    } catch (error) {
      return null;
    }
  }

  function playBattleMusic() {
    stopMusic(true);
    const file = MUSIC_FILES.battle[Math.floor(Math.random() * MUSIC_FILES.battle.length)];
    const volume = file === "战斗音乐4.mp3" ? 0.4 : 0.74;
    playMusicTrack("battle", file, volume);
  }

  function playBossMusic(phase = 1) {
    stopMusic(true);
    const track = MUSIC_FILES.boss[0] || MUSIC_FILES.boss[Math.max(0, Math.min(MUSIC_FILES.boss.length - 1, phase - 1))];
    playMusicTrack("battle", track, 0.7);
  }

  function playOneShot(file, volume = 1) {
    const audio = new Audio(musicPath(file));
    audio.preload = "auto";
    audio.volume = clamp(volume * sfxMaster(), 0, 1);
    const result = audio.play();
    if (result && typeof result.then === "function") {
      result.catch(() => {});
    }
    return audio;
  }

  function playPreBattleAudio() {
    const file = PREBATTLE_AUDIO[Math.floor(Math.random() * PREBATTLE_AUDIO.length)];
    audioCueState.prebattle = file;
    prebattleStartedAt = performance.now();
    prebattleAudio = playOneShot(file, 1);
  }

  function preBattleRemainingMs() {
    if (!prebattleAudio) {
      return 0;
    }
    const duration = Number.isFinite(prebattleAudio.duration) && prebattleAudio.duration > 0
      ? prebattleAudio.duration
      : 4.8;
    const elapsed = (performance.now() - prebattleStartedAt) / 1000;
    return Math.max(0, (duration - elapsed) * 1000);
  }

  function stopPreBattleAudio() {
    if (!prebattleAudio) {
      return;
    }
    prebattleAudio.pause();
    prebattleAudio.currentTime = 0;
    prebattleAudio = null;
    prebattleStartedAt = 0;
  }

  function playBossIntroMusic() {
    stopBossIntroMusic();
    bossIntroAudio = playOneShot("蒋王博士入场.mp3", 0.95);
    bossIntroStartedAt = performance.now();
  }

  function bossIntroMusicRemainingMs() {
    if (!bossIntroAudio) {
      return 0;
    }
    if (bossIntroAudio.ended) {
      return 0;
    }
    const duration = Number.isFinite(bossIntroAudio.duration) && bossIntroAudio.duration > 0
      ? bossIntroAudio.duration
      : 10.2;
    const elapsed = (performance.now() - bossIntroStartedAt) / 1000;
    return Math.max(0, (duration - elapsed) * 1000);
  }

  function stopBossIntroMusic() {
    if (!bossIntroAudio) {
      return;
    }
    bossIntroAudio.pause();
    bossIntroAudio.currentTime = 0;
    bossIntroAudio = null;
    bossIntroStartedAt = 0;
  }

  function playCountdownBeep(step) {
    const ctx = getCountdownBoostContext();
    if (!ctx) {
      return;
    }
    audioCueState.countdownBeepCount += 1;
    const now = ctx.currentTime + 0.01;
    const frequencies = step === 0
      ? [660]
      : step === 1
        ? [740]
        : step === 2
          ? [880]
          : [1046, 1318];
    frequencies.forEach((frequency) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(frequency, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.12 * sfxMaster(), now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.25);
    });
  }

  function playBellChime() {
    audioCueState.bellCount += 1;
    const ctx = getCountdownBoostContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime + 0.03;
    const strikes = [0, 0.18, 0.42];
    strikes.forEach((offset, index) => {
      const strikeTime = now + offset;
      [1760, 2637].forEach((frequency, partial) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, strikeTime);
        gain.gain.setValueAtTime(0.0001, strikeTime);
        gain.gain.linearRampToValueAtTime((partial === 0 ? 0.16 : 0.075) * sfxMaster(), strikeTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, strikeTime + 0.9 + index * 0.1);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(strikeTime);
        oscillator.stop(strikeTime + 1.05);
      });
    });
  }

  function playBattleEndCue() {
    if (game.endCuePlayed) {
      return;
    }
    game.endCuePlayed = true;
    stopMusic(true);
    const file = BATTLE_END_AUDIO[Math.floor(Math.random() * BATTLE_END_AUDIO.length)];
    audioCueState.end = file;
    playOneShot(file, 1);
    playBellChime();
  }

  function playBossResultMusic() {
    if (game.bossResultMusicPlayed) {
      return;
    }
    game.bossResultMusicPlayed = true;
    stopMusic(true);
    audioCueState.end = "结算音乐.mp3";
    playOneShot("结算音乐.mp3", 1);
  }

  let lastFriendlyFireAt = 0;
  function playFriendlyFireSound() {
    const now = performance.now();
    if (now - lastFriendlyFireAt < 260) {
      return;
    }
    lastFriendlyFireAt = now;
    audioCueState.friendlyCount += 1;
    playOneShot(FRIENDLY_FIRE_AUDIO, 1);
  }

  function switchMenuMusic() {
    let nextIndex = musicState.menuIndex;
    while (nextIndex === musicState.menuIndex) {
      nextIndex = Math.floor(Math.random() * MUSIC_FILES.menu.length);
    }
    musicState.menuIndex = nextIndex;
    try {
      window.localStorage.setItem(MENU_TRACK_KEY, String(musicState.menuIndex));
    } catch (error) {
      // Ignore storage failures.
    }
    setMusicLabel();
    if (activeScreen === "menu" || activeScreen === "settings" || activeScreen === "modes" || activeScreen === "exit" || activeScreen === "intro") {
      playMenuMusic();
    }
  }

  function randomizeMenuTrack() {
    let nextIndex = musicState.menuIndex;
    while (nextIndex === musicState.menuIndex) {
      nextIndex = Math.floor(Math.random() * MUSIC_FILES.menu.length);
    }
    musicState.menuIndex = nextIndex;
    setMusicLabel();
    if (activeScreen === "menu" || activeScreen === "intro") {
      playMenuMusic();
    }
  }

  function toggleMenuVolume() {
    musicState.menuVolume = musicState.menuVolume === "high" ? "low" : "high";
    try {
      window.localStorage.setItem(MENU_VOLUME_KEY, musicState.menuVolume);
    } catch (error) {
      // Ignore storage failures.
    }
    setMusicLabel();
    if (musicState.key && musicState.key.startsWith("menu:") && musicState.audio) {
      const file = musicState.key.slice("menu:".length);
      musicState.baseVolume = menuVolumeValue() * menuTrackGain(file);
      musicState.audio.volume = clamp(musicState.baseVolume * musicMaster(), 0, 1);
    }
  }

  function arenaScaleForGame() {
    return game.mode === "multi" || game.mode === "boss" ? 1 + (game.teamSize - 1) * 0.15 : 1;
  }

  function applyWorldDimensions(force = false) {
    const nextMode = window.matchMedia("(max-width: 720px) and (orientation: portrait)").matches
      ? "portrait"
      : "desktop";
    const nextScale = arenaScaleForGame();
    if (nextMode === worldMode && nextScale === worldArenaScale && !force) {
      return false;
    }

    worldMode = nextMode;
    worldArenaScale = nextScale;
    const base = nextMode === "portrait" ? PORTRAIT_WORLD : DESKTOP_WORLD;
    WORLD = {
      width: Math.round(base.width * nextScale),
      height: Math.round(base.height * nextScale),
      wall: Math.round(base.wall * nextScale)
    };
    FIELD = {
      left: WORLD.wall,
      top: WORLD.wall,
      right: WORLD.width - WORLD.wall,
      bottom: WORLD.height - WORLD.wall
    };
    return true;
  }

  function startStateFor(player) {
    const states = START_STATES[worldMode] || START_STATES.desktop;
    return states[player - 1];
  }

  function handleViewportChange() {
    const changed = applyWorldDimensions();
    if (changed && activeScreen === "battle" && !game.preludeActive) {
      resetBattle();
    }
    fitCanvas();
    fitNinjaCanvas();
  }

  function scheduleIntro(callback, delay) {
    const id = window.setTimeout(callback, delay);
    introTimers.push(id);
    return id;
  }

  function clearIntroTimers() {
    introTimers.forEach((id) => window.clearTimeout(id));
    introTimers = [];
  }

  function restartMusicPulse() {
    document.documentElement.style.setProperty("--beat-duration", `${BGM_BEAT}s`);
    document.body.classList.remove("music-pulse");
    void document.body.offsetWidth;
    document.body.classList.add("music-pulse");
  }

  function setupAudio() {
    if (audioState.ctx) {
      return true;
    }

    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) {
      return false;
    }

    try {
      const audioContext = new AudioCtor();
      const master = audioContext.createGain();
      const compressor = audioContext.createDynamicsCompressor();
      master.gain.value = 0.16;
      compressor.threshold.value = -22;
      compressor.knee.value = 18;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.22;
      master.connect(compressor);
      compressor.connect(audioContext.destination);

      const noise = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
      const channel = noise.getChannelData(0);
      for (let index = 0; index < channel.length; index += 1) {
        channel[index] = Math.random() * 2 - 1;
      }

      audioState.ctx = audioContext;
      audioState.master = master;
      audioState.noise = noise;
      return true;
    } catch (error) {
      return false;
    }
  }

  function playTone(startTime, frequency, duration, gainValue, type, endFrequency) {
    const audioContext = audioState.ctx;
    if (!audioContext) {
      return;
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, startTime);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainValue, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(gain);
    gain.connect(audioState.master);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.03);
  }

  function playNoise(startTime, duration, gainValue, filterType, filterFrequency) {
    const audioContext = audioState.ctx;
    if (!audioContext || !audioState.noise) {
      return;
    }

    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = audioState.noise;
    filter.type = filterType || "highpass";
    filter.frequency.setValueAtTime(filterFrequency || 6000, startTime);
    gain.gain.setValueAtTime(gainValue, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioState.master);
    source.start(startTime);
    source.stop(startTime + duration + 0.02);
  }

  function scheduleAudioStep(step, time) {
    const bassNotes = [55, 55, 65.41, 49, 55, 73.42, 65.41, 49];
    if (step === 0 || step === 6 || step === 8 || step === 14) {
      playTone(time, 138, 0.22, 0.32, "sine", 43);
    }
    if (step === 4 || step === 12) {
      playNoise(time, 0.12, 0.085, "bandpass", 1900);
      playTone(time, 180, 0.09, 0.05, "triangle", 120);
    }
    if (step % 2 === 0) {
      playNoise(time, step % 4 === 0 ? 0.045 : 0.03, step % 4 === 0 ? 0.045 : 0.026, "highpass", 7200);
    }
    if (step % 4 === 0) {
      const note = bassNotes[(step / 4) % bassNotes.length];
      playTone(time, note, 0.5, 0.075, "triangle");
    }
    if (step === 2 || step === 7 || step === 10 || step === 15) {
      const arpNotes = [440, 523.25, 659.25, 392];
      const note = arpNotes[(step + 1) % arpNotes.length];
      playTone(time, note, 0.16, 0.022, "triangle");
    }
  }

  function runAudioScheduler() {
    const audioContext = audioState.ctx;
    if (!audioContext || !audioState.running) {
      return;
    }

    const stepDuration = BGM_BEAT / 4;
    if (audioState.nextTime < audioContext.currentTime - 0.5) {
      audioState.nextTime = audioContext.currentTime + 0.08;
    }

    while (audioState.nextTime < audioContext.currentTime + 0.14) {
      scheduleAudioStep(audioState.step, audioState.nextTime);
      audioState.nextTime += stepDuration;
      audioState.step = (audioState.step + 1) % 16;
    }
  }

  function startAudioScheduler() {
    if (!audioState.ctx || audioState.running || audioState.ctx.state !== "running") {
      return;
    }
    audioState.running = true;
    audioState.step = 0;
    audioState.nextTime = audioState.ctx.currentTime + 0.08;
    runAudioScheduler();
    audioState.scheduler = window.setInterval(runAudioScheduler, 25);
    restartMusicPulse();
  }

  function startAudio() {
    musicState.unlocked = true;
    if (musicState.audio && musicState.audio.paused) {
      const playResult = musicState.audio.play();
      if (playResult && typeof playResult.then === "function") {
        playResult.then(() => {
          musicState.pending = null;
          audioState.running = true;
        }).catch(() => {});
      }
      return;
    }
    syncScreenMusic(activeScreen);
  }

  function renderIntroGroup() {
    if (!introGroupLeft || !introGroupRight) {
      return;
    }
    const roster = CHARACTERS.filter((character) => !character.intrusion);
    const left = [];
    const right = [];
    for (const character of roster) {
      if (character.id === "jige") {
        left.unshift(character);
      } else if (character.id === "rengzi") {
        right.unshift(character);
      } else if (left.length <= right.length) {
        left.push(character);
      } else {
        right.push(character);
      }
    }
    const build = (items) => items.map((character, index) => {
      const front = index === 0;
      const step = items.length > 8 ? 9.2 : 12;
      const x = index * step;
      const bottom = 40 + index * 2.4;
      const size = Math.max(42, 112 - index * (items.length > 8 ? 7 : 8));
      const src = character.sprite || character.portrait;
      const visual = src
        ? `<img class="intro-group-img" src="${src}" alt="${escapeHtml(character.name)}">`
        : `<span class="character-ball" style="--ball:${character.color};--ball-light:${character.light};--ball-dark:${character.dark};--glow:${character.glow};">${escapeHtml(characterBallLabel(character))}</span>`;
      return `
        <span class="intro-group-char ${front ? "front" : ""}" style="--x:${x}%;--bottom:${bottom}%;--size:${size}px">
          ${visual}
          <b>${escapeHtml(character.name)}</b>
        </span>
      `;
    }).join("");
    introGroupLeft.innerHTML = build(left);
    introGroupRight.innerHTML = build(right);
  }

  function runIntro() {
    clearIntroTimers();
    if (settings.skipIntro) {
      introComplete = true;
      introReady = false;
      introOverlay.classList.add("is-hidden");
      introOverlay.setAttribute("aria-hidden", "true");
      document.body.classList.remove("intro-mode", "intro-group-visible");
      if (introGroup) introGroup.classList.add("is-leaving");
      showScreen("menu");
      return;
    }
    document.body.classList.remove("intro-group-visible");
    if (introGroup) {
      introGroup.classList.remove("is-leaving");
      renderIntroGroup();
    }
    if (introMenuAnimation) {
      introMenuAnimation.cancel();
      introMenuAnimation = null;
    }
    introTitle.style.opacity = "";
    introTitle.style.transform = "";
    document.body.classList.add("intro-mode");
    document.body.classList.remove("menu-reveal");
    document.body.dataset.screen = "intro";
    activeScreen = "intro";
    introComplete = false;
    introLeaving = false;
    introReady = false;
    introOverlay.classList.remove("is-hidden", "is-transitioning", "is-incoming", "is-impact");
    introOverlay.setAttribute("aria-hidden", "false");
    introClick.classList.remove("is-visible", "is-hidden");
    introFlash.classList.remove("is-flashing");
    introG304.querySelectorAll(".intro-letter").forEach((letter) => {
      letter.classList.remove("is-visible");
    });
    restartMusicPulse();
    startAudio();

    const letters = Array.from(introG304.querySelectorAll(".intro-letter"));
    letters.forEach((letter, index) => {
      scheduleIntro(() => {
        letter.classList.add("is-visible");
      }, 260 + index * 300);
    });

    scheduleIntro(() => {
      introOverlay.classList.add("is-incoming");
      document.body.classList.add("intro-group-visible");
    }, 1700);

    scheduleIntro(() => {
      introOverlay.classList.add("is-impact");
    }, 2540);

    scheduleIntro(() => {
      introReady = true;
      introClick.classList.add("is-visible");
    }, 3300);
  }

  function beginMenuTransition() {
    if (introComplete) {
      return;
    }

    const fromRect = introTitle.getBoundingClientRect();
    const toRect = menuTitle.getBoundingClientRect();
    const scaleX = fromRect.width > 0 ? toRect.width / fromRect.width : 0.4;
    const scaleY = fromRect.height > 0 ? toRect.height / fromRect.height : 0.4;
    const offsetX = toRect.left - fromRect.left;
    const offsetY = toRect.top - fromRect.top;

    document.body.classList.add("menu-reveal");
    introOverlay.classList.add("is-transitioning");
    introClick.classList.add("is-hidden");
    if (introGroup) {
      introGroup.classList.add("is-leaving");
    }
    document.body.classList.remove("intro-group-visible");

    if (introMenuAnimation) {
      introMenuAnimation.cancel();
    }
    introMenuAnimation = introTitle.animate(
      [
        { transform: "translate(0, 0) scale(1, 1)", opacity: 1 },
        {
          transform: `translate(${offsetX}px, ${offsetY}px) scale(${scaleX}, ${scaleY})`,
          opacity: 0
        }
      ],
      {
        duration: 1120,
        easing: "cubic-bezier(0.4, 0.05, 0.2, 1)",
        fill: "forwards"
      }
    );

    scheduleIntro(() => {
      finishIntro();
    }, 1500);
  }

  function finishIntro() {
    if (introComplete) {
      return;
    }

    clearIntroTimers();
    introComplete = true;
    introLeaving = false;
    introReady = false;
    introOverlay.classList.add("is-hidden");
    introOverlay.setAttribute("aria-hidden", "true");
    introTitle.style.opacity = "";
    introTitle.style.transform = "";
    document.body.classList.remove("intro-mode", "menu-reveal", "intro-group-visible");
    if (introGroup) {
      introGroup.classList.add("is-leaving");
    }
    document.body.dataset.screen = "menu";
    activeScreen = "menu";
    showScreen("menu");
  }

  function handleIntroStart() {
    if (!introReady || introLeaving || introComplete) {
      return;
    }

    introLeaving = true;
    introReady = false;
    introClick.classList.remove("is-visible");
    introClick.classList.add("is-hidden");
    startAudio();
    restartMusicPulse();
    playOneShot("开始.ogg", 0.9);
    introFlash.classList.remove("is-flashing");
    void introFlash.offsetWidth;
    introFlash.classList.add("is-flashing");

    scheduleIntro(() => {
      beginMenuTransition();
    }, 3000);
  }

  function skipIntro() {
    clearIntroTimers();
    if (introMenuAnimation) {
      introMenuAnimation.cancel();
      introMenuAnimation = null;
    }
    introOverlay.classList.add("is-hidden");
    introOverlay.setAttribute("aria-hidden", "true");
    introTitle.style.opacity = "";
    introTitle.style.transform = "";
    introTitle.style.animation = "";
    document.body.classList.remove("intro-mode", "menu-reveal");
    document.body.classList.add("music-pulse");
    document.body.dataset.screen = "menu";
    introComplete = true;
    introLeaving = false;
    introReady = false;
    activeScreen = "menu";
    showScreen("menu");
  }

  function openModeModal(title, text) {
    modeModalTitle.textContent = title;
    modeModalText.textContent = text;
    modeModal.classList.add("is-open");
    modeModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    modeModalClose.focus();
  }

  function closeModeModal() {
    modeModal.classList.remove("is-open");
    modeModal.setAttribute("aria-hidden", "true");
    if (!exitModal.classList.contains("is-open")) {
      document.body.classList.remove("modal-open");
    }
  }

  function openInfoModal(eyebrow, title, html) {
    infoEyebrow.textContent = eyebrow;
    infoTitle.textContent = title;
    infoBody.innerHTML = html;
    infoModal.classList.add("is-open");
    infoModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    infoClose.focus();
  }

  function closeInfoModal() {
    updateNoticeOpen = false;
    window.clearTimeout(updateNoticeTimer);
    infoModal.classList.remove("is-open");
    infoModal.setAttribute("aria-hidden", "true");
    if (!exitModal.classList.contains("is-open")
      && !modeModal.classList.contains("is-open")) {
      document.body.classList.remove("modal-open");
    }
  }

  function loadBetCoins() {
    try {
      const raw = Number(window.localStorage.getItem(BET_KEY));
      betState.coins = Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
    } catch (error) {
      betState.coins = 0;
    }
    updateCoinDisplays();
  }

  function saveBetCoins() {
    try {
      window.localStorage.setItem(BET_KEY, String(betState.coins));
    } catch (error) {
      // Coins remain usable for this session.
    }
  }

  function loadShop() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(SHOP_KEY) || "{}");
      if (SHOP_ITEMS.some((item) => item.id === saved.skin)) {
        shopState.skin = saved.skin;
      }
    } catch (error) {
      shopState.skin = "default";
    }
    applyShopSkin();
  }

  function saveShop() {
    try {
      window.localStorage.setItem(SHOP_KEY, JSON.stringify(shopState));
    } catch (error) {
      // Optional persistence.
    }
  }

  function applyShopSkin() {
    const item = SHOP_ITEMS.find((entry) => entry.id === shopState.skin) || SHOP_ITEMS[0];
    document.documentElement.style.setProperty("--cyan", item.colors[0]);
    document.documentElement.style.setProperty("--p1", item.colors[1]);
    document.body.dataset.shopSkin = item.id;
  }

  function buyShopItem(id) {
    const item = SHOP_ITEMS.find((entry) => entry.id === id);
    if (!item) {
      return;
    }
    if (item.id === shopState.skin) {
      showToast("已经拥有该应援色");
      return;
    }
    if (betState.coins < item.cost) {
      showToast("竞猜币不足");
      return;
    }
    betState.coins -= item.cost;
    shopState.skin = item.id;
    saveBetCoins();
    saveShop();
    applyShopSkin();
    updateCoinDisplays();
    showToast(`已购买：${item.name}`);
    openShop();
  }

  function updateCoinDisplays() {
    if (menuCoins) {
      menuCoins.textContent = String(betState.coins);
    }
    if (bettingCoins) {
      bettingCoins.textContent = `竞猜币 ${betState.coins}`;
    }
  }

  function resetBettingState() {
    betState.pick = null;
    betState.settled = false;
    betState.won = false;
    game.betPick = null;
    game.betSettled = false;
    bettingBar.hidden = true;
    bettingStatus.textContent = "选择支持的角色";
    bettingOptions.querySelectorAll("[data-bet]").forEach((button) => {
      button.disabled = false;
      button.classList.remove("is-picked", "is-win", "is-loss");
    });
    updateCoinDisplays();
  }

  function showBettingBar() {
    if (game.mode === "tower" || game.fighters.length < 2) {
      bettingBar.hidden = true;
      return;
    }
    if (game.mode === "multi") {
      betP1.textContent = `红队 · ${game.teamSize}人`;
      betP2.textContent = `蓝队 · ${game.teamSize}人`;
    } else {
      const first = game.fighters.find((fighter) => fighter.teamId === "red") || game.fighters[0];
      const second = game.fighters.find((fighter) => fighter.teamId === "blue") || game.fighters[1];
      betP1.textContent = `P1 · ${first.char.name}`;
      betP2.textContent = `P2 · ${second.char.name}`;
    }
    bettingBar.hidden = false;
    updateCoinDisplays();
    if (!betState.pick && !betState.settled) {
      bettingStatus.textContent = "选择支持的角色";
    }
  }

  function placeBet(player) {
    if (game.mode === "tower" || game.over || !game.started || game.preludeActive || betState.pick || betState.settled) {
      return;
    }
    const number = Number(player);
    if (number !== 1 && number !== 2) {
      return;
    }
    betState.pick = number;
    game.betPick = number;
    bettingOptions.querySelectorAll("[data-bet]").forEach((button) => {
      const selected = Number(button.dataset.bet) === number;
      button.disabled = true;
      button.classList.toggle("is-picked", selected);
    });
    const name = game.mode === "multi"
      ? (number === 1 ? "红队" : "蓝队")
      : game.fighters[number - 1].char.name;
    bettingStatus.textContent = `已押 ${name}，等待结算`;
  }

  function settleBet() {
    if (betState.settled || !game.over) {
      return;
    }
    betState.settled = true;
    game.betSettled = true;
    const winnerTeam = game.winnerTeam;
    const pickedTeam = betState.pick === 1 ? "red" : betState.pick === 2 ? "blue" : null;
    const winnerLabel = game.mode === "multi"
      ? (winnerTeam === "red" ? "红队" : winnerTeam === "blue" ? "蓝队" : "")
      : (game.winner ? game.winner.char.name : "");
    if (betState.pick && winnerTeam && pickedTeam === winnerTeam) {
      betState.coins += 100;
      betState.won = true;
      resultBet.textContent = `竞猜成功 · ${winnerLabel} 获胜，+100 竞猜币`;
      saveBetCoins();
    } else if (betState.pick && !winnerTeam) {
      resultBet.textContent = "竞猜平局 · 本局没有胜者";
    } else if (betState.pick) {
      resultBet.textContent = "竞猜未中 · 下次再来";
    } else {
      resultBet.textContent = "";
    }
    bettingOptions.querySelectorAll("[data-bet]").forEach((button) => {
      button.disabled = true;
      const number = Number(button.dataset.bet);
      const won = Boolean(winnerTeam && (number === 1 ? "red" : "blue") === winnerTeam);
      button.classList.toggle("is-win", won);
      button.classList.toggle("is-loss", Boolean(betState.pick === number && winnerTeam && !won));
    });
    if (betState.pick) {
      bettingStatus.textContent = betState.won
        ? "竞猜成功 +100"
        : winnerTeam ? "竞猜未中" : "本局平局";
    }
    updateCoinDisplays();
  }

  function openUpdateNotice() {
    updateNoticeOpen = true;
    window.clearTimeout(updateNoticeTimer);
    updateNoticeTimer = window.setTimeout(() => {
      if (updateNoticeOpen) {
        unlockAchievement("notice_30");
      }
    }, 30000);
    openInfoModal("Update Notice", "更新公告", `
      <p class="update-lead">v1.3版本已更新，欢迎大家前来游玩！</p>
      <section>
        <h3><span class="version-tag">v1.3</span> · 新增内容</h3>
        <ul>
          <li>新增 15 个成就，成就总数达到 20 个：资深玩家、一起大乱斗！、不是怎么老被炸呀！、我还能蒸！、火之意志、苦行东南山、优势在我、你很认真嘛……、比白面能蒸、味还中！、我直接打你！、爬塔之路、爬塔新秀、资深爬塔、爬塔大师。</li>
          <li>「苦行东南山」新增镀层：没有人员倒下的情况下击败蒋王博士，成就页显示镀层徽章与达成时间。</li>
          <li>新增角色羁绊「B426」：多人模式中同一队伍同时包含鸡哥、扔子、鹿头、赵吊时，全队生命 +200、移速 +10%。</li>
          <li>新增「宿舍」地图：上下铺、书桌、吊灯等宿舍风格装饰；鹿头获得临时技能「五块二」，老蒋靠近会一起看表并念出「鹿头我看看你手表的五块二！」。</li>
          <li>宿舍彩蛋「死尸大赛」：参战角色包含至少两名鹿头 / 赵吊 / 鸡哥 / 扔子时触发，随机 1–10 秒后恢复移动，期间每 2 秒回复 50 血；最后恢复者喊出「我去56了！」，其余人大笑，全体主动技能 CD 减少 2 秒，技能 CD 70 秒。</li>
          <li>主界面 BGM 更换为《乱斗吧！G304》两首主题曲，原六首主界面音乐已移除，主界面按钮显示当前曲目序号。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v1.3</span> · 角色调整</h3>
        <ul>
          <li>铸币削弱：三步上篮伤害 200 → 150，减速 5 秒 → 4 秒；上梁山去反弹概率 40% → 30%，林冲状态长矛横斩 75 → 60 伤害。</li>
          <li>ZC：所有弹墙伤害减半，主动顶飞撞墙 25 → 12.5，被动甩飞撞墙 50 → 25。</li>
          <li>老蒋：士兵上限 5 → 4（每个 30 血、每 5 秒发射 40 伤害子弹、承担 15% 伤害、主动 CD 18 秒）。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v1.3</span> · 作者的话</h3>
        <p class="update-author">感谢大家玩到 v1.3！这次补完了成就与宿舍彩蛋，调整了铸币、ZC 和老蒋的强度，也换上了两首新的主界面主题曲。后续还会继续更新，敬请期待。</p>
      </section>
      <section>
        <h3><span class="version-tag">v1.2</span> · 新增内容</h3>
        <ul>
          <li>新增 4 名角色：少爷、机长、石头、厨师，角色总数达到 22 名。</li>
          <li>新增成就系统：主菜单「成就」入口、解锁弹窗与本机永久记录；解锁时播放「开始」音效。</li>
          <li>主界面大标题可点击，右侧会弹出小提示「你知道吗，其实设定上我是能互动的……」。</li>
          <li>图鉴改版为「G304花名册」，副标题「群众毕至，神人咸集。」；左侧 401–422 角色长条，右侧显示原图鉴信息。</li>
          <li>手机端花名册支持左右滑动上方立绘切换角色。</li>
          <li>新增 Boss 战胜利过场：蒋王博士退回海峡、离场，随后白旗入场投降，并播放 Boss 战胜利音乐。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v1.2</span> · 角色调整</h3>
        <ul>
          <li>鸡哥：地漏伤害改为 100，放置的地漏 11 秒后消失。</li>
          <li>扔子：跳绳不再闪避技能，改为跳绳期间自身大幅加速。</li>
          <li>老蒋：士兵无存在时间、上限 5 个，每个 30 血、每 5 秒发射 40 伤害子弹、替老蒋承担 15% 伤害；主动 CD 18 秒；被动「金圆券大放送」在生命低于 500 时消耗 20% 生命，立即 +3 士兵并回满全部士兵，CD 60 秒。</li>
          <li>丁丁：主动 CD 15 秒；甲沟炎鞭腿从 125 起每次递减 25；触发后永久减速并每秒 -10 生命。</li>
          <li>ZC：主动结束后顶飞对手，对手 5 秒内逐渐减速，主动顶飞撞墙每次 -25 生命；被动甩飞撞墙仍为 -50 生命。</li>
          <li>赵吊：主动 CD 13 秒；肉丸碰壁 3 次后分裂，分裂体刷新存在时间。</li>
          <li>铸币：重做主动「三步上篮」与被动「上梁山去」；林冲状态长矛横斩每次 75 伤害。</li>
          <li>六斤：姥姥改为承担技能伤害的 30%，不再承担固定伤害；姥姥倒下后对手本局移速减慢。</li>
          <li>开局所有角色改为随机方向移动，增强每局随机性。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v1.2</span> · Boss 战优化</h3>
        <ul>
          <li>「出兵」按挑战者人数释放等量单位，人越多兵越多。</li>
          <li>决堤技能改为从场地上方平滑灌入后生效。</li>
          <li>「火烧长沙城」范围大幅扩大。</li>
          <li>Boss 战胜利后播放过场与 Boss 胜利音乐，过场和音乐结束后才弹出结算。</li>
          <li>Boss 战结算页面播放「结算音乐」；其他对局恢复「叮叮叮 + 战斗结束」音效。</li>
          <li>过场期间隐藏 Boss 血条与 K.O. 遮罩，画面更干净。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v1.2</span> · 游戏优化</h3>
        <ul>
          <li>新增成就页面与解锁弹窗，解锁后永久记录。</li>
          <li>「G304花名册」重排为左侧角色长条 + 右侧图鉴信息，手机端滑动立绘换人。</li>
          <li>Boss 战胜利过场与结算音乐分离，普通对局不再误播 Boss 结算音乐。</li>
          <li>修复若干界面显示与音频播放问题。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v1.2</span> · 作者的话</h3>
        <p class="update-author">感谢大家玩到 v1.2！这次更新了 4 名新角色、成就系统、花名册改版和 Boss 战胜利过场，后续还会继续补角色与技能，敬请期待。</p>
      </section>
      <section>
        <h3><span class="version-tag">v1.1</span> · 上一版本</h3>
        <ul>
          <li>新增蒋王博士首领战（1–4 人、三阶段、士兵 / 机枪兵 / 坦克 / 战舰、三星评价）。</li>
          <li>新增商店、爬塔挑战、2v2 / 3v3 / 4v4 多人模式与火影单挑训练场。</li>
          <li>新增图鉴主动 / 被动实战演示、角色图片入场与开场合影。</li>
          <li>新增主界面 / 战斗 / Boss BGM、开局语音与「开始」音效。</li>
          <li>新增操场、食堂、厕所、教室等地图彩蛋与场景装饰。</li>
          <li>角色与战斗优化：鸡哥、扔子、丁丁、大润、臭给、小孩、超级机枪射手、铸币等。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v1.0</span> · 上一版本</h3>
        <ul>
          <li>新增「火影单挑 · 训练场」框架：10×4 身位长方体场地、镜头跟随与视差背景、摇杆/WASD 移动、轻微惯性、普通攻击、340 万生命、奥义点与替身术；进入即播放战斗 BGM。</li>
          <li>人物图鉴新增 9 张高清立绘：鸡哥、扔子、陈金国、肖头、六斤、丁丁、大润、大狗、臭给；老蒋暂用原占位。</li>
          <li>战斗开场改为实际角色入场：3 拉近 P1 / 2 拉近 P2 / 1 恢复全景；倒计时透明且与战斗 BGM 同时播放。</li>
          <li>主界面 BGM 只在启动游戏时随机，返回主界面不再自动换歌；BGM1 音量降低到 72%。</li>
          <li>每个对局内新增倍速滑杆，可调 0.5×–2.0×，单人和爬塔等所有战斗通用。</li>
          <li>爬塔新增每五层椭圆进度、角色入场行走动画与 BOSS 图标；BOSS 血量按玩家当前强度调整。</li>
          <li>爬塔前 10 层只出现 1 个小球，通过第 10 层后才可能出现 2 个。</li>
          <li>选择强化后另外两项移出画面，选中项移到中央并显示「已选择加成」。</li>
          <li>爬塔选角改为列表下移、上方显示立绘与技能；开始后角色走向塔内并播放过场。</li>
          <li>倒计时「山东开心！」固定在屏幕正中央。</li>
          <li>爬塔进度自动保存；退出时提示「是否退出爬塔挑战？你的进度已经保存」，再次进入从保存层继续。</li>
          <li>扔子被动改为肉身碰撞触发跳绳；爬塔小球不再显示随机技能名称。</li>
          <li>修复爬塔多小球可能卡住：被烟雾/闪避/吸收的投掷物立即销毁，帧循环加入异常隔离。</li>
          <li>设置新增音乐音量、音效音量与「旧版逻辑」：投掷物追踪目标，同时对局时间减少 5 秒。</li>
          <li>角色图鉴改为左右滑动查看，新增分类筛选、主动与被动实战演示。</li>
          <li>新增爬塔挑战：锁定角色、1–2 个随机技能小球、每 5 层 BOSS、三选一强化、失败结算最高层数。</li>
          <li>新增多人模式：2v2 / 3v3 / 4v4，红蓝队伍分别选人；可开启友伤并播放「炸队友」提示音。</li>
          <li>地图彩蛋全部隐藏，只保留地图名称与场景描述。</li>
          <li>对局时间改为 180 秒；战斗顶部显示「角色 VS 角色」与剩余倒计时。</li>
          <li>肖头主动 CD 改为 15 秒，锁定时不再减速；丁丁甲沟炎概率改为 30%。</li>
          <li>多人模式倒计时加入 3 / 2 / 1 提示音，开始前语音在倒计时前停止，避免盖住倒计时音效。</li>
          <li>选择地图时选人 BGM 不中断，并叠加随机「战斗开始前」语音；语音完整播放后才进入场地。</li>
          <li>切换到对局使用从上而下的黑屏淡入淡出；多人地图随 2v2 / 3v3 / 4v4 扩大。</li>
          <li>对局结束随机播放 2 个「战斗结束」语音并叠加自制的叮铃铃钟声。</li>
          <li>茶杯头倒计时额外增益；战斗音乐 4 保持原音量。</li>
          <li>竞猜支持单人或红蓝队伍；结算新增「返回主界面」。</li>
          <li>新增主界面 / 图鉴 / 战斗 BGM 和商店入口（当前敬请期待）。</li>
        </ul>
      </section>
      <section>
        <h3><span class="version-tag">v0.1</span> · 更早版本</h3>
        <ul>
          <li>最初的五人自动战斗原型：鸡哥、扔子、陈金国、肖头、六斤。</li>
          <li>基础主菜单、选人、自动对战和结算流程。</li>
        </ul>
      </section>
      <p>当前版本：v1.3 · 上一版本：v1.2</p>
    `);
  }

  function openShop() {
    updateNoticeOpen = false;
    window.clearTimeout(updateNoticeTimer);
    const items = SHOP_ITEMS.map((item) => {
      const owned = item.id === shopState.skin;
      return `
        <div class="shop-item ${owned ? "is-owned" : ""}">
          <i style="--a:${item.colors[0]};--b:${item.colors[1]}"></i>
          <div><strong>${item.name}</strong><small>${item.cost === 0 ? "默认" : `${item.cost} 竞猜币`}</small></div>
          <button type="button" data-shop-buy="${item.id}" ${owned ? "disabled" : ""}>${owned ? "使用中" : "购买"}</button>
        </div>
      `;
    }).join("");
    openInfoModal("Shop", "商店", `
      <div class="coin-line">当前竞猜币：${betState.coins}</div>
      <p>商店系统已开放：使用竞猜币购买主界面与战斗界面应援色，购买后立即生效并永久保存。</p>
      <div class="shop-list">${items}</div>
      <p class="shop-note">更多商品（角色皮肤、特效包）将在后续版本开放。</p>
    `);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function lerp(from, to, amount) {
    return from + (to - from) * amount;
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function rgba(hex, alpha) {
    const raw = hex.replace("#", "");
    const value = parseInt(raw, 16);
    const red = (value >> 16) & 255;
    const green = (value >> 8) & 255;
    const blue = value & 255;
    return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
  }

  function roundRectPath(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const minutes = String(Math.floor(total / 60)).padStart(2, "0");
    const remain = String(total % 60).padStart(2, "0");
    return `${minutes}:${remain}`;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 1800);
  }

  function loadSettings() {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw);
      if (typeof saved.effects === "boolean") {
        settings.effects = saved.effects;
      }
      if (typeof saved.healthBars === "boolean") {
        settings.healthBars = saved.healthBars;
      }
      const savedSpeed = Number(saved.speed);
      if (SPEED_OPTIONS.includes(savedSpeed)) {
        settings.speed = savedSpeed;
      }
      const savedMusicVolume = Number(saved.musicVolume);
      if (Number.isFinite(savedMusicVolume)) {
        settings.musicVolume = clamp(savedMusicVolume, 0, 1);
      }
      const savedSfxVolume = Number(saved.sfxVolume);
      if (Number.isFinite(savedSfxVolume)) {
        settings.sfxVolume = clamp(savedSfxVolume, 0, 1);
      }
      if (typeof saved.legacyProjectiles === "boolean") {
        settings.legacyProjectiles = saved.legacyProjectiles;
      }
      if (typeof saved.skipIntro === "boolean") {
        settings.skipIntro = saved.skipIntro;
      }
    } catch (error) {
      // file:// or privacy modes may block storage; defaults still work.
    }
  }

  function saveSettings() {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      // Settings stay valid for this session.
    }
  }

  function applySettingsUI() {
    effectsToggle.classList.toggle("is-on", settings.effects);
    effectsToggle.setAttribute("aria-checked", String(settings.effects));
    healthBarsToggle.classList.toggle("is-on", settings.healthBars);
    healthBarsToggle.setAttribute("aria-checked", String(settings.healthBars));

    speedGroup.querySelectorAll("[data-speed]").forEach((button) => {
      const isActive = Number(button.dataset.speed) === settings.speed;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    const musicPercent = Math.round(settings.musicVolume * 100);
    const sfxPercent = Math.round(settings.sfxVolume * 100);
    musicVolumeRange.value = String(musicPercent);
    musicVolumeValue.textContent = `${musicPercent}%`;
    sfxVolumeRange.value = String(sfxPercent);
    sfxVolumeValue.textContent = `${sfxPercent}%`;
    legacyToggle.classList.toggle("is-on", settings.legacyProjectiles);
    legacyToggle.setAttribute("aria-checked", String(settings.legacyProjectiles));
    skipIntroToggle.classList.toggle("is-on", settings.skipIntro);
    skipIntroToggle.setAttribute("aria-checked", String(settings.skipIntro));
    applyAudioVolumes();
  }

  function setSetting(key, value, message) {
    settings[key] = value;

    if (key === "effects" && !value) {
      game.particles = [];
      game.shockwaves = [];
    }

    saveSettings();
    applySettingsUI();
    showToast(message);
  }

  function loadSelection() {
    try {
      const raw = window.localStorage.getItem(SELECTION_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw);
      if (CHARACTER_MAP.has(saved[1])) {
        selectState.picks[1] = saved[1];
      }
      if (CHARACTER_MAP.has(saved[2])) {
        selectState.picks[2] = saved[2];
      }
    } catch (error) {
      // Keep defaults.
    }
  }

  function saveSelection() {
    try {
      window.localStorage.setItem(SELECTION_KEY, JSON.stringify(selectState.picks));
    } catch (error) {
      // Selection persistence is optional.
    }
  }

  function showScreen(name) {
    const target = screens.find((screen) => screen.dataset.screen === name);
    if (!target) {
      return;
    }

    const leavingBattle = activeScreen === "battle" && name !== "battle";
    activeScreen = name;
    screens.forEach((screen) => {
      screen.classList.toggle("is-active", screen === target);
    });
    document.body.dataset.screen = name;

    if (leavingBattle) {
      resetBattleField();
    }

    if (name === "select") {
      renderSelect();
    }
    if (name === "boss-select") {
      renderBossSelect();
    }
    if (name === "multi-select") {
      renderMultiSelect();
    }
    if (name === "tower") {
      renderTowerHub();
    }
    if (name === "tower-select") {
      renderTowerSelect();
    } else {
      cancelTowerSelectEnter();
    }
    if (name === "tower-upgrade") {
      renderTowerUpgrades();
    }
    if (name === "gallery") {
      renderGallery();
    } else {
      stopGalleryDemo();
    }
    if (name === "achievements") {
      renderAchievements();
    }
    if (name === "ninja") {
      unlockAchievement("ninja");
      lastFrame = performance.now();
      startNinjaTraining();
      requestAnimationFrame(() => {
        if (activeScreen === "ninja") {
          fitNinjaCanvas();
          renderNinja();
        }
      });
    } else {
      stopNinjaTraining();
    }
    if (name === "ninja-roster") {
      renderNinjaRoster();
    }
    if (name === "ninja-hub" || name === "ninja-rank" || name === "ninja-roster" || name === "ninja") {
      requestNinjaLandscape();
    } else {
      releaseNinjaLandscape();
    }
    if (name === "menu") {
      randomizeMenuArt();
    }
    if (name !== "battle") {
      hideBattleResult();
    }

    if (name === "battle") {
      lastFrame = performance.now();
      requestAnimationFrame(() => {
        if (activeScreen === "battle") {
          fitCanvas();
          render();
        }
      });
    }
    syncScreenMusic(name);
  }

  function updateBattleSpeedUI() {
    if (!battleSpeedRange || !battleSpeedValue) {
      return;
    }
    const speed = clamp(Number(game.speed) || 1, 0.5, 2);
    battleSpeedRange.value = speed.toFixed(1);
    battleSpeedValue.textContent = `${speed.toFixed(1)}×`;
  }

  function resetBattleSpeed() {
    game.speed = clamp(Number(settings.speed) || 1, 0.5, 2);
    updateBattleSpeedUI();
  }

  function setBattleSpeed(value, notify = false) {
    game.speed = clamp(Number(value) || 1, 0.5, 2);
    updateBattleSpeedUI();
    if (notify) {
      showToast(`对局倍速：${game.speed.toFixed(1)}×`);
    }
  }

  function selectedCharacter(player) {
    return CHARACTER_MAP.get(selectState.picks[player]) || CHARACTERS[0];
  }

  function characterBallLabel(character) {
    const labels = {
      dingding: "丁",
      laojiang: "蒋",
      darun: "润",
      dagou: "狗",
      chougei: "臭"
    };
    return labels[character.id] || character.name.slice(0, 1);
  }

  function characterVisualHtml(character, imageClass, ballClass) {
    if (character.sprite) {
      return `<img class="${imageClass}" src="${character.sprite}" alt="${escapeHtml(character.name)}">`;
    }
    return `<span class="character-ball ${ballClass}" style="--ball: ${character.color}; --ball-light: ${character.light}; --ball-dark: ${character.dark}; --glow: ${character.glow};">${escapeHtml(characterBallLabel(character))}</span>`;
  }

  function randomizeMenuArt() {
    if (!menuMiniP1 || !menuMiniP2) {
      return;
    }
    const pool = CHARACTERS.slice();
    const first = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const second = pool[Math.floor(Math.random() * pool.length)];
    const hp = '<span class="mini-hp"><i></i></span>';
    menuMiniP1.innerHTML = `${hp}${characterVisualHtml(first, "", "mini-character-ball")}`;
    menuMiniP2.innerHTML = `${hp}${characterVisualHtml(second, "", "mini-character-ball")}`;
    menuMiniP1.setAttribute("aria-label", first.name);
    menuMiniP2.setAttribute("aria-label", second.name);
    if (menuArtCaption) {
      menuArtCaption.innerHTML = `<i></i>${escapeHtml(first.name)} VS ${escapeHtml(second.name)} · 技能对战预览`;
    }
  }

  function ensureMultiTeams() {
    const pools = {
      red: MULTI_DEFAULT_RED,
      blue: MULTI_DEFAULT_BLUE
    };
    for (const team of ["red", "blue"]) {
      const list = multiState.teams[team].filter((id) => CHARACTER_MAP.has(id)).slice(0, multiState.size);
      while (list.length < multiState.size) {
        const pool = pools[team];
        const unused = pool.find((id) => !list.includes(id));
        const fallback = CHARACTERS.find((character) => !list.includes(character.id));
        list.push(unused || (fallback ? fallback.id : CHARACTERS[0].id));
      }
      multiState.teams[team] = list;
    }
  }

  function renderMultiSlots(team, container, countElement) {
    const list = multiState.teams[team];
    container.innerHTML = list.map((characterId, index) => {
      const character = CHARACTER_MAP.get(characterId);
      const active = multiState.activeTeam === team && multiState.activeSlot === index;
      if (!character) {
        return `<button type="button" class="multi-slot is-empty ${active ? "is-active" : ""}" data-team="${team}" data-slot="${index}"><span class="multi-slot-index">${team === "red" ? "R" : "B"}${index + 1}</span><span class="multi-slot-empty">选择角色</span></button>`;
      }
      return `
        <button type="button" class="multi-slot ${active ? "is-active" : ""}" data-team="${team}" data-slot="${index}" style="--fighter: ${character.color}; --glow: ${character.glow};">
          <span class="multi-slot-index">${team === "red" ? "R" : "B"}${index + 1}</span>
          <span class="multi-slot-visual">${characterVisualHtml(character, "multi-slot-img", "multi-slot-ball")}</span>
          <span class="multi-slot-name">${escapeHtml(character.name)}</span>
        </button>
      `;
    }).join("");
    const filledIds = new Set(list.filter(Boolean));
    const hasB426 = DORM_BOND_IDS.every((id) => filledIds.has(id));
    countElement.textContent = `${list.filter(Boolean).length}/${multiState.size}${hasB426 ? " · B426" : ""}`;
  }

  function renderMultiSelect() {
    ensureMultiTeams();
    if (multiState.activeSlot >= multiState.size) {
      multiState.activeSlot = 0;
    }
    multiSizeGroup.querySelectorAll("[data-multi-size]").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.multiSize) === multiState.size);
    });
    friendlyFireToggle.checked = multiState.friendlyFire;
    renderMultiSlots("red", redSlots, redTeamCount);
    renderMultiSlots("blue", blueSlots, blueTeamCount);
    multiRoster.innerHTML = CHARACTERS.map((character) => `
      <button type="button" class="multi-roster-card" data-multi-character="${character.id}" style="--fighter: ${character.color}; --glow: ${character.glow};">
        <span class="multi-roster-visual">${characterVisualHtml(character, "multi-roster-img", "multi-roster-ball")}</span>
        <b>${escapeHtml(character.name)}</b>
        <small>${escapeHtml(character.active.name)}</small>
      </button>
    `).join("");
    const complete = ["red", "blue"].every((team) => multiState.teams[team].every(Boolean));
    multiStartBtn.disabled = !complete;
    const label = multiStartBtn.querySelector(".start-label");
    if (label) {
      label.innerHTML = `开始 ${multiState.size}v${multiState.size}<small>红队 VS 蓝队</small>`;
    }
  }

  function assignMultiCharacter(characterId) {
    if (!CHARACTER_MAP.has(characterId)) {
      return;
    }
    ensureMultiTeams();
    const team = multiState.activeTeam;
    const list = multiState.teams[team];
    list[multiState.activeSlot] = characterId;
    let nextSlot = (multiState.activeSlot + 1) % multiState.size;
    for (let offset = 1; offset <= multiState.size; offset += 1) {
      const candidate = (multiState.activeSlot + offset) % multiState.size;
      if (!list[candidate]) {
        nextSlot = candidate;
        break;
      }
    }
    multiState.activeSlot = nextSlot;
    renderMultiSelect();
  }

  function loadTowerBest() {
    try {
      const saved = Number(window.localStorage.getItem(TOWER_BEST_KEY));
      if (Number.isFinite(saved) && saved > 0) {
        towerState.best = Math.floor(saved);
      }
    } catch (error) {
      // Local storage can be unavailable on file://.
    }
  }

  function loadTowerRun() {
    try {
      const raw = window.localStorage.getItem(TOWER_RUN_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw);
      if (!saved || !CHARACTER_MAP.has(saved.playerId)) {
        return;
      }
      const floor = Math.max(1, Math.min(999, Math.floor(Number(saved.floor) || 1)));
      const buffs = saved.buffs || {};
      towerState.savedRun = {
        playerId: saved.playerId,
        floor,
        buffs: {
          hp: Math.max(0, Number(buffs.hp) || 0),
          cdPercent: Math.max(0, Math.min(0.6, Number(buffs.cdPercent) || 0)),
          cdFlat: Math.max(0, Math.min(4, Number(buffs.cdFlat) || 0)),
          duration: Math.max(0, Math.min(1.5, Number(buffs.duration) || 0)),
          speed: Math.max(0, Math.min(1.8, Number(buffs.speed) || 0))
        }
      };
    } catch (error) {
      // Ignore corrupted or blocked saves.
    }
  }

  function saveTowerRun() {
    if (!towerState.runActive || !towerState.playerId) {
      return;
    }
    towerState.savedRun = {
      playerId: towerState.playerId,
      floor: towerState.floor,
      buffs: { ...towerState.buffs }
    };
    try {
      window.localStorage.setItem(TOWER_RUN_KEY, JSON.stringify(towerState.savedRun));
    } catch (error) {
      // Progress still remains in memory for this session.
    }
  }

  function clearTowerRunSave() {
    towerState.savedRun = null;
    try {
      window.localStorage.removeItem(TOWER_RUN_KEY);
    } catch (error) {
      // Ignore storage failures.
    }
  }

  function saveTowerBest() {
    try {
      window.localStorage.setItem(TOWER_BEST_KEY, String(towerState.best));
    } catch (error) {
      // Best record still stays for this session.
    }
  }

  function updateTowerBest(floor) {
    if (floor > towerState.best) {
      towerState.best = floor;
      saveTowerBest();
    }
    if (towerBest) {
      towerBest.textContent = String(towerState.best);
    }
  }

  function renderTowerHub() {
    if (towerBest) {
      towerBest.textContent = String(towerState.best);
    }
    if (!towerStartBtn || !towerSaveNote || !towerResetBtn) {
      return;
    }
    const saved = towerState.savedRun;
    if (saved) {
      const character = CHARACTER_MAP.get(saved.playerId);
      towerStartBtn.textContent = `继续第 ${saved.floor} 层`;
      towerSaveNote.hidden = false;
      towerSaveNote.textContent = `已保存进度：${character ? character.name : "角色"} · 第 ${saved.floor} 层`;
      towerResetBtn.hidden = false;
    } else {
      towerStartBtn.textContent = "开始挑战";
      towerSaveNote.hidden = true;
      towerSaveNote.textContent = "";
      towerResetBtn.hidden = true;
    }
  }

  function cancelTowerSelectEnter() {
    towerSelectEnterTimers.forEach((timer) => window.clearTimeout(timer));
    towerSelectEnterTimers = [];
    if (towerSelectStage) {
      towerSelectStage.classList.remove("is-starting");
    }
    if (towerEnterCharacter) {
      towerEnterCharacter.hidden = true;
      towerEnterCharacter.style.opacity = "0";
    }
  }

  function renderTowerSelect() {
    cancelTowerSelectEnter();
    towerState.selectedId = null;
    towerSelectStage.classList.remove("has-selection", "is-starting");
    towerSelectDetail.hidden = true;
    towerSelectedLabel.hidden = true;
    towerSelectedStartBtn.hidden = true;
    towerEnterCharacter.hidden = true;
    towerSelectTitle.textContent = "选择挑战角色";
    towerRoster.innerHTML = CHARACTERS.map((character) => `
      <button type="button" class="tower-char-card" data-tower-character="${character.id}" style="--fighter: ${character.color}; --glow: ${character.glow};">
        <span class="tower-char-art">${characterVisualHtml(character, "", "tower-char-ball")}</span>
        <strong>${escapeHtml(character.name)}</strong>
        <small>${escapeHtml(character.active.name)} · ${escapeHtml(character.passive.name)}</small>
        <em>选择并锁定</em>
      </button>
    `).join("");
  }

  function selectTowerCharacter(characterId) {
    const character = CHARACTER_MAP.get(characterId);
    if (!character) {
      return;
    }
    towerState.selectedId = characterId;
    towerSelectTitle.textContent = `已选择角色 ${character.name}`;
    towerSelectedLabel.hidden = false;
    towerSelectedLabel.textContent = "本次挑战角色已锁定";
    towerSelectDetail.hidden = false;
    towerSelectedStartBtn.hidden = false;
    towerSelectPortrait.innerHTML = characterVisualHtml(character, "", "tower-select-ball");
    towerSelectSkills.innerHTML = `
      <p class="eyebrow">${escapeHtml(character.role)}</p>
      <h3>${escapeHtml(character.name)}</h3>
      <p class="tower-select-summary">${escapeHtml(character.summary)}</p>
      <div class="tower-select-skill">
        <span>主动 · ${escapeHtml(character.active.name)} <em>CD ${character.active.cooldown}s</em></span>
        <p>${escapeHtml(character.active.short)}</p>
      </div>
      <div class="tower-select-skill">
        <span>被动 · ${escapeHtml(character.passive.name)} <em>CD ${character.passive.cooldown}s</em></span>
        <p>${escapeHtml(character.passive.short)}</p>
      </div>
    `;
    towerSelectStage.classList.add("has-selection");
    towerRoster.querySelectorAll("[data-tower-character]").forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.towerCharacter === characterId);
    });
  }

  function beginTowerCharacterEnter() {
    if (!towerState.selectedId || towerSelectStage.classList.contains("is-starting")) {
      return;
    }
    const character = CHARACTER_MAP.get(towerState.selectedId);
    if (!character) {
      return;
    }
    towerSelectEnterTimers.forEach((timer) => window.clearTimeout(timer));
    towerSelectEnterTimers = [];
    towerSelectStage.classList.add("is-starting");
    if (PERF_LITE) {
      startTowerRun(towerState.selectedId);
      return;
    }
    towerEnterCharacter.innerHTML = characterVisualHtml(character, "", "tower-select-ball");
    towerEnterCharacter.hidden = false;
    const portraitRect = towerSelectPortrait.getBoundingClientRect();
    towerEnterCharacter.style.transition = "none";
    towerEnterCharacter.style.left = `${portraitRect.left + portraitRect.width / 2}px`;
    towerEnterCharacter.style.top = `${portraitRect.top + portraitRect.height / 2}px`;
    towerEnterCharacter.style.opacity = "1";
    void towerEnterCharacter.offsetWidth;
    towerEnterCharacter.style.transition = "";
    towerSelectEnterTimers.push(window.setTimeout(() => {
      towerEnterCharacter.style.left = "50%";
      towerEnterCharacter.style.top = "46%";
    }, 120));
    towerSelectEnterTimers.push(window.setTimeout(() => {
      towerEnterCharacter.style.left = "112%";
      towerEnterCharacter.style.top = "46%";
      towerEnterCharacter.style.opacity = "0";
    }, 1050));
    towerSelectEnterTimers.push(window.setTimeout(() => {
      towerEnterCharacter.hidden = true;
      startTowerRun(towerState.selectedId);
    }, 1750));
  }

  function towerBuffSummary() {
    const buffs = towerState.buffs;
    return `生命 +${Math.round(buffs.hp)} · 冷却 -${Math.round(buffs.cdPercent * 100)}% / -${buffs.cdFlat.toFixed(1)}秒 · 持续 +${Math.round(buffs.duration * 100)}% · 移速 +${Math.round(buffs.speed * 100)}%`;
  }

  function rollTowerUpgrades() {
    const keys = Object.keys(TOWER_UPGRADES);
    for (let index = keys.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [keys[index], keys[swapIndex]] = [keys[swapIndex], keys[index]];
    }
    towerState.choices = keys.slice(0, 3);
  }

  function renderTowerUpgrades() {
    if (towerUpgradeCommitTimer) {
      window.clearTimeout(towerUpgradeCommitTimer);
      towerUpgradeCommitTimer = null;
    }
    if (!towerState.choices.length) {
      rollTowerUpgrades();
    }
    towerUpgradeTitle.textContent = `第 ${towerState.floor} 层通过`;
    towerUpgradeCards.classList.remove("is-choosing");
    towerUpgradeChoiceLabel.hidden = true;
    towerUpgradeCards.innerHTML = towerState.choices.map((key) => {
      const upgrade = TOWER_UPGRADES[key];
      return `
        <button type="button" class="tower-upgrade-card" data-tower-upgrade="${key}">
          <span class="tower-upgrade-icon">${upgrade.icon}</span>
          <strong>${upgrade.name}</strong>
          <p>${upgrade.desc}</p>
          <b>${upgrade.tag} · 选择此项</b>
        </button>
      `;
    }).join("");
    towerUpgradeStats.textContent = towerBuffSummary();
    if (towerUpgradeMarkerTimer) {
      window.clearTimeout(towerUpgradeMarkerTimer);
      towerUpgradeMarkerTimer = null;
    }
    renderTowerPath(towerUpgradePath, towerState.floor);
    const { end } = towerSegmentBounds(towerState.floor);
    const nextFloor = towerState.floor + 1;
    if (nextFloor <= end && towerState.floor % 5 !== 0) {
      towerUpgradeMarkerTimer = window.setTimeout(() => {
        towerUpgradeMarkerTimer = null;
        if (activeScreen === "tower-upgrade" && towerState.pendingUpgrade) {
          moveTowerPathMarker(towerUpgradePath, nextFloor);
        }
      }, 420);
    }
  }

  function applyTowerUpgrade(key) {
    if (!towerState.pendingUpgrade) {
      return;
    }
    if (PERF_LITE) {
      commitTowerUpgrade(key);
      return;
    }
    const card = towerUpgradeCards.querySelector(`[data-tower-upgrade="${key}"]`);
    if (activeScreen !== "tower-upgrade" || !card) {
      commitTowerUpgrade(key);
      return;
    }
    towerState.pendingUpgrade = false;
    towerUpgradeChoiceLabel.hidden = false;
    towerUpgradeChoiceLabel.textContent = "已选择加成";
    towerUpgradeCards.classList.add("is-choosing");
    const containerRect = towerUpgradeCards.getBoundingClientRect();
    const containerCenter = containerRect.left + containerRect.width / 2;
    const cards = Array.from(towerUpgradeCards.querySelectorAll("[data-tower-upgrade]"));
    cards.forEach((item, index) => {
      if (item === card) {
        const rect = item.getBoundingClientRect();
        const delta = containerCenter - (rect.left + rect.width / 2);
        item.classList.add("is-chosen");
        item.style.transform = `translateX(${delta}px) scale(1.04)`;
      } else {
        const direction = index < cards.indexOf(card) ? -1 : 1;
        item.classList.add("is-rejected");
        item.style.transform = `translateX(${direction * 140}vw)`;
        item.style.opacity = "0";
      }
    });
    if (towerUpgradeCommitTimer) {
      window.clearTimeout(towerUpgradeCommitTimer);
    }
    towerUpgradeCommitTimer = window.setTimeout(() => {
      towerUpgradeCommitTimer = null;
      if (activeScreen === "tower-upgrade") {
        commitTowerUpgrade(key);
      }
    }, 1100);
  }

  function commitTowerUpgrade(key) {
    const buffs = towerState.buffs;
    if (key === "hp") {
      buffs.hp += 180;
    } else if (key === "cdPercent") {
      buffs.cdPercent = Math.min(0.6, buffs.cdPercent + 0.08);
    } else if (key === "cdFlat") {
      buffs.cdFlat = Math.min(4, buffs.cdFlat + 0.6);
    } else if (key === "duration") {
      buffs.duration = Math.min(1.5, buffs.duration + 0.15);
    } else if (key === "speed") {
      buffs.speed = Math.min(1.8, buffs.speed + 0.08);
    } else {
      return;
    }
    towerState.choices = [];
    towerState.floor += 1;
    towerState.pendingUpgrade = false;
    if (towerState.floor % 5 === 1) {
      showTowerPathIntro(towerState.floor, () => startTowerFloor());
    } else {
      startTowerFloor();
    }
  }

  function resetTowerBuffs() {
    towerState.buffs = {
      hp: 0,
      cdPercent: 0,
      cdFlat: 0,
      duration: 0,
      speed: 0
    };
  }

  function towerSegmentBounds(floor) {
    const start = Math.floor((Math.max(1, floor) - 1) / 5) * 5 + 1;
    return { start, end: start + 4 };
  }

  function towerPathNodeLeft(floor) {
    const { start } = towerSegmentBounds(floor);
    const index = floor - start;
    return `${(index + 0.5) * 20}%`;
  }

  function clearTowerPathTimers() {
    if (towerPathTimer) {
      window.clearTimeout(towerPathTimer);
      towerPathTimer = null;
    }
    if (towerUpgradeMarkerTimer) {
      window.clearTimeout(towerUpgradeMarkerTimer);
      towerUpgradeMarkerTimer = null;
    }
  }

  function renderTowerPath(container, floor, options = {}) {
    if (!container) {
      return;
    }
    const { start, end } = towerSegmentBounds(floor);
    const character = CHARACTER_MAP.get(towerState.playerId) || CHARACTERS[0];
    const nodes = [];
    for (let nodeFloor = start; nodeFloor <= end; nodeFloor += 1) {
      const boss = nodeFloor % 5 === 0;
      const current = nodeFloor === floor;
      nodes.push(`
        <div class="tower-path-node ${boss ? "is-boss" : ""} ${current ? "is-current" : ""}" data-tower-node="${nodeFloor}" style="left: ${towerPathNodeLeft(nodeFloor)};">
          ${boss ? '<span class="boss-crown" aria-hidden="true">♛</span>' : ""}
          <b>${nodeFloor}</b>
          <small>${boss ? "BOSS" : "FLOOR"}</small>
        </div>
      `);
    }
    container.innerHTML = `
      <div class="tower-path-rail"></div>
      ${nodes.join("")}
      <div class="tower-path-marker" style="left: ${options.fromLeft ? "-12%" : towerPathNodeLeft(floor)};">
        ${characterVisualHtml(character, "", "tower-path-ball")}
      </div>
    `;
    if (options.fromLeft) {
      const marker = container.querySelector(".tower-path-marker");
      const target = towerPathNodeLeft(floor);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (marker && marker.isConnected) {
            marker.style.left = target;
          }
        });
      });
    }
  }

  function moveTowerPathMarker(container, floor) {
    if (!container) {
      return;
    }
    const marker = container.querySelector(".tower-path-marker");
    if (marker) {
      marker.style.left = towerPathNodeLeft(floor);
    }
    container.querySelectorAll("[data-tower-node]").forEach((node) => {
      node.classList.toggle("is-current", Number(node.dataset.towerNode) === floor);
    });
  }

  function showTowerPathIntro(floor, callback, options = {}) {
    clearTowerPathTimers();
    const { start, end } = towerSegmentBounds(floor);
    towerState.floor = floor;
    towerPathTitle.textContent = start === end ? `第 ${start} 层` : `第 ${start}–${end} 层`;
    towerPathMessage.textContent = `即将进入第 ${floor} 层，Let's Go！！！！！`;
    showScreen("tower-path");
    renderTowerPath(towerPathTrack, floor, { fromLeft: !options.resume });
    towerPathTimer = window.setTimeout(() => {
      towerPathTimer = null;
      if (activeScreen === "tower-path" && towerState.runActive) {
        callback();
      }
    }, 1680);
  }

  function startTowerRun(characterId) {
    if (!CHARACTER_MAP.has(characterId)) {
      return;
    }
    resetBattleSpeed();
    clearTowerPathTimers();
    clearTowerRunSave();
    towerState.runActive = true;
    towerState.floor = 1;
    towerState.playerId = characterId;
    towerState.enemies = [];
    towerState.choices = [];
    towerState.pendingUpgrade = false;
    resetTowerBuffs();
    showTowerPathIntro(1, () => startTowerFloor());
  }

  function resumeTowerRun() {
    if (!towerState.savedRun) {
      return;
    }
    resetBattleSpeed();
    clearTowerPathTimers();
    const saved = towerState.savedRun;
    towerState.runActive = true;
    towerState.floor = saved.floor;
    towerState.playerId = saved.playerId;
    towerState.buffs = { ...saved.buffs };
    towerState.enemies = [];
    towerState.choices = [];
    towerState.pendingUpgrade = false;
    showTowerPathIntro(saved.floor, () => startTowerFloor(), { resume: true });
  }

  function generateTowerEnemies(floor) {
    const boss = floor % 5 === 0;
    if (boss) {
      const character = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
      const playerMaxHp = 1000 + towerState.buffs.hp;
      return [{
        charId: character.id,
        boss: true,
        name: character.name,
        color: character.color,
        light: character.light,
        dark: character.dark,
        glow: character.glow,
        maxHp: Math.round(playerMaxHp * 1.15 + 40 + floor * 6),
        damageMul: 0.92 + floor * 0.008,
        cooldownMul: 0.98,
        radius: FIGHTER_RADIUS
      }];
    }
    const count = floor <= 10 ? 1 : (Math.random() < 0.55 ? 1 : 2);
    const pool = CHARACTERS.slice();
    return Array.from({ length: count }, (_, index) => {
      const color = TOWER_BALL_COLORS[Math.floor(Math.random() * TOWER_BALL_COLORS.length)];
      const source = pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || CHARACTERS[0];
      const baseHp = 520 + floor * 92;
      return {
        charId: source.id,
        boss: false,
        name: `${color.name}·${source.name}`,
        color: color.color,
        light: color.light,
        dark: color.dark,
        glow: color.glow,
        maxHp: Math.round(count === 2 ? baseHp * 0.62 : baseHp),
        damageMul: 0.78 + floor * 0.035,
        cooldownMul: 1,
        radius: 30,
        index
      };
    });
  }

  function startTowerFloor() {
    if (!towerState.runActive || !towerState.playerId) {
      return;
    }
    towerState.enemies = generateTowerEnemies(towerState.floor);
    saveTowerRun();
    game.mode = "tower";
    game.teamSize = 1;
    game.friendlyFire = false;
    game.towerFloor = towerState.floor;
    game.towerBoss = towerState.floor % 5 === 0;
    game.map = MAPS[Math.floor(Math.random() * MAPS.length)] || MAP_MAP.get("classic");
    game.teams = {
      red: [towerState.playerId],
      blue: towerState.enemies.map((enemy) => enemy.charId)
    };
    game.started = false;
    game.preludeActive = false;
    cancelBattleTransition();
    playSceneTransition(() => {
      if (!towerState.runActive) {
        return;
      }
      showScreen("battle");
      resetBattle();
      game.preludeActive = true;
      game.started = false;
      battleScreen.classList.add("is-prelude");
      battleEntryOverlay.classList.add("is-active");
      battleEntryOverlay.setAttribute("aria-hidden", "false");
      battleEntryCountdown.textContent = "";
      battleEntryMap.textContent = game.towerBoss
        ? `第 ${towerState.floor} 层 · BOSS`
        : `爬塔 · 第 ${towerState.floor} 层`;
      bettingBar.hidden = true;
      hideBattleResult();
    }, () => {
      if (activeScreen === "battle" && game.preludeActive) {
        startBattleEntrance();
      }
    });
  }

  function startMultiBattle() {
    ensureMultiTeams();
    const complete = ["red", "blue"].every((team) => multiState.teams[team].every(Boolean));
    if (!complete) {
      showToast("请先填满红蓝两队的所有角色槽位");
      return;
    }
    multiState.friendlyFire = friendlyFireToggle.checked;
    game.mode = "multi";
    game.teamSize = multiState.size;
    game.friendlyFire = multiState.friendlyFire;
    game.teams = {
      red: multiState.teams.red.slice(),
      blue: multiState.teams.blue.slice()
    };
    resetBattleSpeed();
    beginBattleSetup();
  }

  function renderSelect() {
    const p1 = selectedCharacter(1);
    const p2 = selectedCharacter(2);

    slotTabs.querySelectorAll("[data-slot]").forEach((button) => {
      const isActive = Number(button.dataset.slot) === selectState.activeSlot;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-selected", String(isActive));
    });

    selectedSlots.innerHTML = [selectedPanelHtml(1, p1), '<div class="vs-divider" aria-hidden="true"><span>VS</span></div>', selectedPanelHtml(2, p2)].join("");

    rosterGrid.innerHTML = CHARACTERS.map((character) => {
      const isP1 = selectState.picks[1] === character.id;
      const isP2 = selectState.picks[2] === character.id;
      return `
        <button type="button" class="roster-card${isP1 ? " is-p1" : ""}${isP2 ? " is-p2" : ""}" data-character="${character.id}" style="--fighter: ${character.color}; --glow: ${character.glow};">
          <span class="roster-badges" aria-hidden="true">
            <span class="roster-badge badge-p1">P1</span>
            <span class="roster-badge badge-p2">P2</span>
          </span>
          <span class="roster-art">${characterVisualHtml(character, "", "roster-ball")}</span>
          <span class="roster-info">
            <h4>${escapeHtml(character.name)}</h4>
            <p>${escapeHtml(character.role)} · ${escapeHtml(character.active.name)}</p>
          </span>
        </button>
      `;
    }).join("");
  }

  function selectedPanelHtml(player, character) {
    const isActive = selectState.activeSlot === player;
    return `
      <article class="selected-panel${isActive ? " is-active" : ""}" data-slot="${player}" style="--fighter: ${character.color}; --glow: ${character.glow};" tabindex="0" role="button" aria-label="选择玩家 ${player} 的角色，当前为${escapeHtml(character.name)}">
        <span class="panel-tag">玩家${player === 1 ? "一" : "二"} <strong>P${player}</strong></span>
        <span class="active-pill">${isActive ? "选择中" : "点击切换"}</span>
        <div class="selected-portrait">${characterVisualHtml(character, "", "selected-ball")}</div>
        <div class="selected-info">
          <p class="eyebrow">${escapeHtml(character.title)}</p>
          <h3>${escapeHtml(character.name)}</h3>
          <p class="selected-role">${escapeHtml(character.role)} · 生命 1000</p>
          <div class="selected-skill">
            <span>主动 · <b>${escapeHtml(character.active.name)}</b></span>
            <em>CD ${character.active.cooldown}s</em>
          </div>
          <p class="selected-passive">${character.passive ? `被动 · <strong>${escapeHtml(character.passive.name)}</strong>${character.passive.cooldown ? ` / CD ${character.passive.cooldown}s` : ""}` : "被动 · 无"}</p>
        </div>
      </article>
    `;
  }

  function renderBossSelect() {
    const count = Math.max(1, Math.min(4, bossState.count));
    while (bossState.picks.length < count) {
      bossState.picks.push("jige");
    }
    bossState.activeSlot = Math.max(0, Math.min(bossState.activeSlot, count - 1));
    if (bossSelectMeta) {
      bossSelectMeta.textContent = `${count} 人`;
    }
    if (bossSelectSlots) {
      bossSelectSlots.innerHTML = bossState.picks.slice(0, count).map((id, index) => {
        const character = CHARACTER_MAP.get(id) || CHARACTERS[0];
        const active = index === bossState.activeSlot;
        return `
          <button type="button" class="boss-slot${active ? " is-active" : ""}" data-boss-slot="${index}" style="--fighter: ${character.color}; --glow: ${character.glow};">
            ${characterVisualHtml(character, "boss-slot-img", "boss-slot-ball")}
            <b>P${index + 1} · ${escapeHtml(character.name)}</b>
          </button>
        `;
      }).join("");
    }
    if (bossSelectRoster) {
      bossSelectRoster.innerHTML = CHARACTERS.map((character) => {
        const used = bossState.picks.slice(0, count).includes(character.id);
        return `
          <button type="button" class="roster-card${used ? " is-p1" : ""}" data-boss-pick="${character.id}" style="--fighter: ${character.color}; --glow: ${character.glow};">
            <span class="roster-art">${characterVisualHtml(character, "", "roster-ball")}</span>
            <span class="roster-info">
              <h4>${escapeHtml(character.name)}</h4>
              <p>${escapeHtml(character.role)} · ${escapeHtml(character.active.name)}</p>
            </span>
          </button>
        `;
      }).join("");
    }
  }

  function galleryTypeOf(character) {
    return GALLERY_CHARACTER_TYPE[character.id] || "ranged";
  }

  function galleryVisibleCharacters() {
    return CHARACTERS.filter((character) => (
      galleryState.filter === "all" || galleryTypeOf(character) === galleryState.filter
    ));
  }

  function currentGalleryCharacter() {
    return CHARACTER_MAP.get(galleryState.selectedId) || CHARACTERS[0];
  }

  function renderGallery() {
    const visible = galleryVisibleCharacters();
    if (!visible.some((character) => character.id === galleryState.selectedId)) {
      galleryState.selectedId = visible[0] ? visible[0].id : CHARACTERS[0].id;
    }
    const character = currentGalleryCharacter();
    const type = galleryTypeOf(character);

    galleryFilters.querySelectorAll("[data-gallery-filter]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.galleryFilter === galleryState.filter);
    });

    const index = CHARACTERS.findIndex((item) => item.id === character.id);
    gallerySkillPanel.style.setProperty("--fighter", character.color);
    gallerySkillPanel.style.setProperty("--glow", character.glow);
    gallerySkillPanel.innerHTML = `
      <div class="gallery-skill-heading">
        <p class="eyebrow">Fighter · ${String(index + 1).padStart(2, "0")}</p>
        <h3>${escapeHtml(character.name)}</h3>
        <p>${escapeHtml(character.title)} · ${escapeHtml(character.role)}</p>
        <span class="gallery-type-pill">${GALLERY_TYPES[type]}</span>
      </div>
      <div class="gallery-skill-block">
        <div class="gallery-skill-title"><b>主动 · ${escapeHtml(character.active.name)}</b><em>CD ${character.active.cooldown}s</em></div>
        <p>${escapeHtml(character.active.short)}</p>
        <small>${escapeHtml(character.active.hud || "")}</small>
      </div>
      ${character.passive ? `
        <div class="gallery-skill-block passive">
          <div class="gallery-skill-title"><b>被动 · ${escapeHtml(character.passive.name)}</b><em>${character.passive.cooldown ? `CD ${character.passive.cooldown}s` : "常驻"}</em></div>
          <p>${escapeHtml(character.passive.short)}</p>
        </div>
      ` : ""}
      <div class="gallery-summary">${escapeHtml(character.summary)}</div>
    `;

    galleryPortrait.style.setProperty("--fighter", character.color);
    galleryPortrait.style.setProperty("--glow", character.glow);
    const galleryImage = character.portrait || character.sprite;
    const visual = galleryImage
      ? `<img class="gallery-detail-img ${character.portrait ? "is-portrait" : ""}" src="${galleryImage}" alt="${escapeHtml(character.name)}立绘">`
      : `<span class="character-ball gallery-detail-ball" style="--ball: ${character.color}; --ball-light: ${character.light}; --ball-dark: ${character.dark}; --glow: ${character.glow};">${escapeHtml(characterBallLabel(character))}</span>`;
    galleryPortrait.innerHTML = `
      <div class="gallery-portrait-ring"></div>
      <div class="gallery-portrait-art">${visual}</div>
      <div class="gallery-portrait-copy">
        <span class="gallery-portrait-number">NO. ${String(index + 1).padStart(3, "0")}</span>
        <h3>${escapeHtml(character.name)}</h3>
        <p>${escapeHtml(character.title)}</p>
      </div>
    `;

    galleryDemoType.textContent = GALLERY_TYPES[type];
    document.querySelectorAll("[data-gallery-demo]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.galleryDemo === galleryState.demoKind);
    });
    const demoLabel = galleryState.demoKind === "passive" && character.passive
      ? `被动「${character.passive.name}」`
      : `主动「${character.active.name}」`;
    galleryDemoCaption.textContent = `${demoLabel}演示 · 黑色小球血量 ∞ · 演示循环`;
    galleryStrip.innerHTML = visible.map((item) => {
      const itemType = galleryTypeOf(item);
      const thumbImage = item.portrait || item.sprite;
      const thumbVisual = thumbImage
        ? `<img class="gallery-thumb-img ${item.portrait ? "is-portrait-thumb" : ""}" src="${thumbImage}" alt="${escapeHtml(item.name)}">`
        : `<span class="character-ball gallery-thumb-ball" style="--ball: ${item.color}; --ball-light: ${item.light}; --ball-dark: ${item.dark}; --glow: ${item.glow};">${escapeHtml(characterBallLabel(item))}</span>`;
      const rosterIndex = CHARACTERS.findIndex((entry) => entry.id === item.id);
      const rosterNumber = String(401 + Math.max(0, rosterIndex));
      return `
        <button type="button" class="gallery-thumb ${item.id === character.id ? "is-active" : ""}" data-gallery-character="${item.id}" aria-label="${escapeHtml(item.name)} · ${GALLERY_TYPES[itemType]}">
          <span class="gallery-thumb-index">${rosterNumber}</span>
          <span class="gallery-thumb-name">${escapeHtml(item.name)}</span>
          <span class="gallery-thumb-visual">${thumbVisual}</span>
        </button>
      `;
    }).join("");

    if (activeScreen === "gallery") {
      markGalleryViewed(character.id);
      startGalleryDemo(character);
      requestAnimationFrame(() => {
        const activeThumb = galleryStrip.querySelector(".gallery-thumb.is-active");
        if (activeThumb) {
          const target = activeThumb.offsetTop - (galleryStrip.clientHeight - activeThumb.offsetHeight) / 2;
          galleryStrip.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
        }
      });
    }
  }

  function setGalleryFilter(filter) {
    if (filter !== "all" && filter !== "ranged" && filter !== "melee") {
      return;
    }
    galleryState.filter = filter;
    renderGallery();
  }

  function selectGalleryCharacter(id, restart = true) {
    if (!CHARACTER_MAP.has(id)) {
      return;
    }
    galleryState.selectedId = id;
    renderGallery();
  }

  function startGalleryDemo(character) {
    stopGalleryDemo();
    if (activeScreen !== "gallery") {
      return;
    }
    galleryState.demoStart = performance.now();
    galleryState.demoCharacterId = character.id;
    const loop = (now) => {
      if (activeScreen !== "gallery" || galleryState.demoCharacterId !== character.id) {
        return;
      }
      drawGalleryDemo(now, character);
      galleryState.demoRaf = requestAnimationFrame(loop);
    };
    galleryState.demoRaf = requestAnimationFrame(loop);
  }

  function stopGalleryDemo() {
    if (galleryState.demoRaf) {
      cancelAnimationFrame(galleryState.demoRaf);
      galleryState.demoRaf = 0;
    }
    galleryState.demoCharacterId = null;
  }

  function drawGalleryDemoArena(ctx) {
    const width = galleryDemoCanvas.width;
    const height = galleryDemoCanvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#03070c";
    ctx.fillRect(0, 0, width, height);

    const field = ctx.createLinearGradient(0, 10, 0, height - 10);
    field.addColorStop(0, "#0e2c3d");
    field.addColorStop(0.55, "#0a2232");
    field.addColorStop(1, "#071924");
    ctx.fillStyle = field;
    ctx.fillRect(10, 10, width - 20, height - 20);

    ctx.strokeStyle = "rgba(126, 224, 255, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 30; x < width - 10; x += 42) {
      ctx.moveTo(x, 10);
      ctx.lineTo(x, height - 10);
    }
    for (let y = 30; y < height - 10; y += 42) {
      ctx.moveTo(10, y);
      ctx.lineTo(width - 10, y);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(0, 0, 0, 0.96)";
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, width - 10, height - 10);
    ctx.strokeStyle = "rgba(158, 224, 255, 0.24)";
    ctx.lineWidth = 1;
    ctx.strokeRect(11, 11, width - 22, height - 22);

    ctx.fillStyle = "rgba(220, 245, 255, 0.42)";
    ctx.font = "800 11px 'Bahnschrift', 'Noto Sans SC', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("DEMO ARENA", 24, 22);
    ctx.textAlign = "right";
    ctx.fillText("黑色小球 · HP ∞", width - 24, 22);
  }

  function drawGalleryDemoCharacter(ctx, character, x, y, scale = 1, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.ellipse(0, 44, 42, 11, 0, 0, TAU);
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fill();

    const image = spriteImages.get(character.id);
    if (image && image.complete && image.naturalWidth) {
      const maxWidth = 128;
      const maxHeight = 116;
      const ratio = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
      const width = image.naturalWidth * ratio;
      const height = image.naturalHeight * ratio;
      ctx.drawImage(image, -width / 2, -height / 2 - 4, width, height);
    } else {
      const ball = ctx.createRadialGradient(-12, -16, 4, 0, 0, 42);
      ball.addColorStop(0, character.light);
      ball.addColorStop(0.55, character.color);
      ball.addColorStop(1, character.dark);
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, TAU);
      ctx.fillStyle = ball;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 30px 'Noto Sans SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(characterBallLabel(character), 0, 2);
    }
    ctx.restore();
  }

  function drawGalleryDemoDummy(ctx, x, y, stun = 0, poison = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y + 34, 34, 10, 0, 0, TAU);
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fill();

    if (poison > 0) {
      ctx.globalAlpha = 0.24 * poison;
      for (let index = 0; index < 5; index += 1) {
        const angle = index * 1.2 + performance.now() * 0.001;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * (28 + index * 4), y + Math.sin(angle) * 18, 18, 0, TAU);
        ctx.fillStyle = "#7dff9c";
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.shadowColor = "rgba(126, 224, 255, 0.42)";
    ctx.shadowBlur = 18;
    const ballGradient = ctx.createRadialGradient(x - 9, y - 11, 3, x, y, 32);
    ballGradient.addColorStop(0, "#263844");
    ballGradient.addColorStop(0.4, "#0b1219");
    ballGradient.addColorStop(1, "#020407");
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, TAU);
    ctx.fillStyle = ballGradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(202, 243, 255, 0.78)";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = "#f2fbff";
    ctx.font = "900 25px 'Bahnschrift', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("∞", x, y + 1);
    ctx.font = "800 10px 'Noto Sans SC', sans-serif";
    ctx.fillStyle = "rgba(225, 247, 255, 0.65)";
    ctx.fillText("HP ∞", x, y + 47);

    if (stun > 0) {
      ctx.globalAlpha = stun;
      ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      for (let index = 0; index < 4; index += 1) {
        const angle = performance.now() * 0.004 + index * (TAU / 4);
        ctx.fillText("★", x + Math.cos(angle) * 42, y - 28 + Math.sin(angle) * 9);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawGalleryDemoProjectile(ctx, projectile) {
    ctx.save();
    ctx.translate(projectile.x, projectile.y);
    ctx.rotate(projectile.rotation || 0);
    if (projectile.type === "orb") {
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, TAU);
      ctx.fillStyle = projectile.color || "#65d8ff";
      ctx.shadowColor = projectile.color || "#65d8ff";
      ctx.shadowBlur = 18;
      ctx.fill();
    } else if (projectile.type === "wool") {
      ctx.fillStyle = "#e8eef5";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#aebbc9";
      ctx.lineWidth = 2;
      for (let index = 0; index < 4; index += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, 6 + index * 3, index, index + 2.4);
        ctx.stroke();
      }
    } else if (projectile.type === "part") {
      ctx.fillStyle = "#b9c7d2";
      ctx.strokeStyle = "#66788a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, -8);
      ctx.lineTo(12, -13);
      ctx.lineTo(15, 7);
      ctx.lineTo(-4, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (projectile.type === "rice") {
      ctx.font = '27px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🍚", 0, 0);
    } else if (projectile.type === "football") {
      ctx.font = '27px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚽", 0, 0);
    } else if (projectile.type === "bullet") {
      ctx.fillStyle = "#ffe27a";
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.roundRect(-13, -4, 26, 8, 4);
      ctx.fill();
    } else if (projectile.type === "urine") {
      ctx.fillStyle = "#f4ea83";
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 10, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 210, 0.6)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (projectile.type === "knife") {
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(10, -6);
      ctx.lineTo(16, 0);
      ctx.lineTo(10, 6);
      ctx.closePath();
      ctx.fillStyle = "#eaf6ff";
      ctx.fill();
      ctx.strokeStyle = "#9fb4c6";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-22, -3);
      ctx.lineTo(-22, 3);
      ctx.closePath();
      ctx.fillStyle = "#6b4a2f";
      ctx.fill();
    } else if (projectile.type === "meatball") {
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, TAU);
      ctx.fillStyle = "#ff8d8d";
      ctx.shadowColor = "#ff8d8d";
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (projectile.type === "spear") {
      ctx.fillStyle = "#e6d08a";
      ctx.beginPath();
      ctx.roundRect(-26, -3, 52, 6, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(18, -6);
      ctx.lineTo(18, 6);
      ctx.closePath();
      ctx.fillStyle = "#fff3c3";
      ctx.fill();
    } else if (projectile.type === "pea") {
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, TAU);
      ctx.fillStyle = "#8dff9d";
      ctx.shadowColor = "#8dff9d";
      ctx.shadowBlur = 10;
      ctx.fill();
    } else if (projectile.type === "slipper") {
      ctx.font = '24px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🩴", 0, 0);
    } else if (projectile.type === "basketball") {
      ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🏀", 0, 0);
    } else if (projectile.type === "fish") {
      ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🐟", 0, 0);
    }
    ctx.restore();
  }

  function drawGalleryDemoRing(ctx, x, y, progress, color) {
    if (progress <= 0 || progress >= 1) {
      return;
    }
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3 - progress * 2;
    ctx.beginPath();
    ctx.arc(x, y, 14 + progress * 54, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawGalleryPassiveDemo(now, character) {
    const ctx = galleryDemoCtx;
    const width = galleryDemoCanvas.width;
    const height = galleryDemoCanvas.height;
    drawGalleryDemoArena(ctx);
    const cycle = ((now - galleryState.demoStart) / 1000) % 3.6;
    const baseX = 134;
    const baseY = 194;
    const dummyX = 470;
    const dummyY = 184;
    let charX = baseX;
    let charY = baseY;
    let charScale = 1;
    let stun = 0;
    const projectiles = [];
    const rings = [];
    const texts = [];
    const addRing = (x, y, start, color = "#ffe39a") => {
      const progress = clamp((cycle - start) / 0.55, 0, 1);
      if (progress > 0 && progress < 1) {
        rings.push({ x, y, progress, color });
      }
    };
    const addText = (x, y, start, text) => {
      const progress = clamp((cycle - start) / 0.8, 0, 1);
      if (progress > 0 && progress < 1) {
        texts.push({ x, y: y - progress * 28, alpha: 1 - progress, text });
      }
    };
    const incoming = (targetX, targetY, start, color = "#ffb0b0", duration = 0.5) => {
      const progress = clamp((cycle - start) / duration, 0, 1);
      if (progress > 0 && progress < 1) {
        projectiles.push({
          type: "orb",
          x: lerp(dummyX - 30, targetX, progress),
          y: lerp(dummyY, targetY, progress),
          color
        });
      }
    };

    if (character.id === "jige") {
      incoming(baseX + 18, baseY, 0.18);
      if (cycle > 0.62) {
        addRing(baseX, baseY, 0.6, "#9fffd3");
        addText(baseX, baseY - 64, 0.62, "味还中！吸收 +50");
        charScale = 1.06 + Math.sin(cycle * 10) * 0.02;
      }
    } else if (character.id === "rengzi") {
      incoming(baseX + 12, baseY, 0.16);
      if (cycle > 0.58 && cycle < 1.35) {
        charY -= Math.sin((cycle - 0.58) / 0.77 * Math.PI) * 42;
      }
      addRing(baseX, baseY, 0.55, "#e8dcff");
      addText(baseX, baseY - 72, 0.55, "自动跳绳！");
    } else if (character.id === "chenjinguo") {
      charY += 13;
      if (cycle > 0.3) {
        addText(baseX, baseY - 70, 0.3, "+75");
        addRing(baseX, baseY, 0.3, "#9fffb8");
      }
      const urine = clamp((cycle - 0.85) / 0.8, 0, 1);
      if (urine > 0 && urine < 1) {
        projectiles.push({ type: "urine", x: lerp(baseX + 35, dummyX - 30, urine), y: lerp(baseY + 22, dummyY, urine), rotation: urine * 3 });
      }
      addRing(dummyX - 28, dummyY, 1.55, "#f5e97f");
      addText(baseX, baseY - 92, 0.7, "开大 · 回血");
    } else if (character.id === "xiaotou") {
      charScale = 1.08;
      addRing(baseX, baseY, 0.15, "#ff8d8d");
      addRing(baseX, baseY, 0.85, "#ff8d8d");
      addText(baseX, baseY - 76, 0.25, "残血增伤 +400");
    } else if (character.id === "liujin") {
      incoming(baseX, baseY - 18, 0.2);
      addRing(baseX + 38, baseY + 42, 0.66, "#ffd5e4");
      addText(baseX + 36, baseY + 8, 0.66, "姥姥分担 -50");
      const grandmaX = baseX - 42;
      const grandmaY = baseY + 48;
      ctx.save();
      ctx.beginPath();
      ctx.arc(grandmaX, grandmaY, 18, 0, TAU);
      ctx.fillStyle = "#d9c7ff";
      ctx.fill();
      ctx.strokeStyle = "#8f78b8";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#4d3b68";
      ctx.font = "800 13px 'Noto Sans SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("姥", grandmaX, grandmaY + 1);
      ctx.restore();
    } else if (character.id === "dingding") {
      const out = clamp((cycle - 0.2) / 0.3, 0, 1);
      const back = clamp((cycle - 0.55) / 0.35, 0, 1);
      charX = lerp(baseX, dummyX - 62, easeOutCubic(out)) - (dummyX - 62 - baseX) * easeInCubic(back);
      addRing(dummyX - 54, dummyY, 0.48, "#ffb1d8");
      addText(dummyX - 44, dummyY - 56, 0.48, "甲沟炎 15%！");
      stun = clamp((cycle - 0.5) / 0.5, 0, 1) * (cycle < 1.6 ? 1 : 0);
      if (cycle > 0.72 && cycle < 1.5) {
        ctx.save();
        ctx.strokeStyle = "#ffb347";
        ctx.lineWidth = 3;
        for (let index = 0; index < 5; index += 1) {
          ctx.beginPath();
          ctx.moveTo(dummyX - 20, dummyY - 25 + index * 10);
          ctx.lineTo(dummyX + 34, dummyY - 38 + index * 10);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (character.id === "laojiang") {
      ctx.save();
      ctx.fillStyle = "rgba(92, 214, 255, 0.24)";
      ctx.fillRect(20, dummyY - 38, width - 40, 76);
      ctx.strokeStyle = "rgba(180, 243, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.strokeRect(20, dummyY - 38, width - 40, 76);
      ctx.restore();
      addText(baseX, baseY - 76, 0.2, "海峡贯穿 · 减速");
    } else if (character.id === "darun") {
      incoming(baseX, baseY, 0.16);
      addRing(baseX, baseY, 0.6, "#fff1a3");
      addText(baseX, baseY - 72, 0.6, "学舌：复制技能");
      const copied = clamp((cycle - 1.0) / 0.7, 0, 1);
      if (copied > 0 && copied < 1) {
        projectiles.push({ type: "rice", x: lerp(baseX + 35, dummyX - 30, copied), y: lerp(baseY - 20, dummyY, copied), rotation: copied * 4 });
      }
    } else if (character.id === "dagou") {
      const out = clamp((cycle - 0.22) / 0.28, 0, 1);
      const back = clamp((cycle - 0.62) / 0.35, 0, 1);
      charX = lerp(baseX, dummyX - 70, easeOutCubic(out)) - (dummyX - 70 - baseX) * easeInCubic(back);
      addRing(dummyX - 62, dummyY, 0.44, "#ffe39a");
      addText(dummyX - 52, dummyY - 56, 0.44, "绊倒 150 · 6秒");
      stun = clamp((cycle - 0.46) / 0.4, 0, 1) * (cycle < 1.5 ? 1 : 0);
    } else if (character.id === "chougei") {
      incoming(baseX + 18, baseY, 0.24);
      ctx.save();
      for (let index = 0; index < 4; index += 1) {
        ctx.beginPath();
        ctx.arc(baseX + Math.cos(cycle * 1.4 + index) * 22, baseY + Math.sin(cycle * 1.1 + index) * 17, 22, 0, TAU);
        ctx.fillStyle = "rgba(200, 216, 226, 0.16)";
        ctx.fill();
      }
      ctx.restore();
      addText(baseX, baseY - 80, 0.28, "烟雾：技能掠过");
    } else if (character.id === "xiaohai") {
      incoming(baseX + 16, baseY, 0.2);
      addRing(baseX, baseY, 0.6, "#ffb36b");
      addText(baseX, baseY - 72, 0.6, "+100 金钱 · 升级枪械");
    } else if (character.id === "zc") {
      incoming(baseX + 16, baseY, 0.2);
      addRing(baseX, baseY, 0.55, "#71e08c");
      addText(baseX, baseY - 78, 0.55, "受击 50% · 飞天大旋转");
      charScale = 1 + Math.sin(cycle * 9) * 0.06;
    } else if (character.id === "zhaodiao") {
      addText(baseX, baseY - 78, 0.25, "累计命中 2 次 · 打响指");
      addText(baseX, baseY - 100, 1.0, "随机增益 / 3 次红温");
      ctx.save();
      ctx.font = '24px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🤞", baseX, baseY + 56);
      ctx.restore();
    } else if (character.id === "lutou") {
      incoming(baseX + 16, baseY, 0.2);
      addRing(baseX, baseY, 0.6, "#7fd0ff");
      addText(baseX, baseY - 78, 0.6, "碰撞 30% · 偷技能「受着」");
    } else if (character.id === "zhubi") {
      addText(baseX, baseY - 78, 0.3, "随机赊账");
      addText(baseX, baseY - 100, 1.0, "+350 生命 或 CD-5");
      addRing(baseX, baseY, 0.5, "#d7c27a");
    } else if (character.id === "manba") {
      addRing(baseX, baseY, 0.2, "#ba9dff");
      addText(baseX, baseY - 78, 0.3, "首次死亡 · 2 秒复活");
      addRing(baseX, baseY, 1.2, "#ba9dff");
      addText(baseX, baseY - 100, 1.2, "吸取对手 10% 生命");
    } else if (character.id === "liangzi") {
      addText(baseX, baseY - 78, 0.25, "乱入角色");
      addText(baseX, baseY - 100, 0.9, "不参加开场合影");
    } else if (character.id === "supergun") {
      incoming(baseX + 16, baseY, 0.2);
      addRing(baseX, baseY, 0.6, "#8dff9d");
      addText(baseX, baseY - 78, 0.6, "元素融合 · 豌豆→投掷物");
      const p = clamp((cycle - 1.0) / 0.6, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "knife", x: lerp(baseX + 40, dummyX - 30, p), y: baseY - 8, rotation: p * 6 });
      }
    } else if (character.id === "shaoye") {
      stun = clamp((cycle - 0.4) / 0.5, 0, 1) * (cycle < 1.9 ? 1 : 0);
      addRing(baseX, baseY, 0.3, "#c39bff");
      addText(baseX, baseY - 82, 0.3, "跳街舞！");
      addText(dummyX, dummyY - 62, 0.6, "哈哈笑");
    } else if (character.id === "jizhang") {
      addRing(baseX, baseY, 0.3, "#ffd166");
      addText(baseX, baseY - 86, 0.3, "KFC 领域 🍗");
    } else if (character.id === "shitou") {
      ctx.save();
      ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🐶", baseX - 44, baseY + 44);
      ctx.restore();
      addText(baseX, baseY - 82, 0.3, "偶买噶🐶");
    } else if (character.id === "chushi") {
      addRing(baseX, baseY, 0.3, "#7fdca4");
      addText(baseX, baseY - 86, 0.3, "这也不能浪费！");
    }

    drawGalleryDemoDummy(ctx, dummyX, dummyY, stun, 0);
    drawGalleryDemoCharacter(ctx, character, charX, charY, charScale);
    for (const projectile of projectiles) {
      drawGalleryDemoProjectile(ctx, projectile);
    }
    for (const ring of rings) {
      drawGalleryDemoRing(ctx, ring.x, ring.y, ring.progress, ring.color);
    }
    for (const textItem of texts) {
      ctx.save();
      ctx.globalAlpha = textItem.alpha;
      ctx.fillStyle = "#ffe39a";
      ctx.font = "900 16px 'Bahnschrift', 'Noto Sans SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(textItem.text, textItem.x, textItem.y);
      ctx.restore();
    }

    ctx.fillStyle = "rgba(235, 249, 255, 0.72)";
    ctx.font = "800 11px 'Noto Sans SC', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(`被动 · ${character.passive ? character.passive.name : "无"}`, 24, height - 20);
    ctx.textAlign = "right";
    ctx.fillText("实战演示 · 被动", width - 24, height - 20);
  }

  function drawGalleryDemo(now, character) {
    if (galleryState.demoKind === "passive") {
      drawGalleryPassiveDemo(now, character);
      return;
    }
    const ctx = galleryDemoCtx;
    const width = galleryDemoCanvas.width;
    const height = galleryDemoCanvas.height;
    drawGalleryDemoArena(ctx);

    const cycle = ((now - galleryState.demoStart) / 1000) % 3.8;
    const baseX = 134;
    const baseY = 194;
    const dummyX = 470;
    const dummyY = 184;
    const projectiles = [];
    const rings = [];
    const texts = [];
    let charX = baseX;
    let charY = baseY;
    let charScale = 1;
    let lock = 0;
    let stun = 0;
    let poison = 0;
    let smoke = 0;
    let soldiers = [];
    let bullets = [];
    const addRing = (x, y, start, color = "#ffe39a", delay = 0) => {
      const progress = clamp((cycle - start - delay) / 0.5, 0, 1);
      if (progress > 0 && progress < 1) {
        rings.push({ x, y, progress, color });
      }
    };
    const addHitText = (x, y, start, text, delay = 0) => {
      const progress = clamp((cycle - start - delay) / 0.7, 0, 1);
      if (progress > 0 && progress < 1) {
        texts.push({ x, y: y - 62 - progress * 30, alpha: 1 - progress, text });
      }
    };

    if (character.id === "jige") {
      for (let index = 0; index < 2; index += 1) {
        const start = 0.24 + index * 0.14;
        const progress = clamp((cycle - start) / 0.5, 0, 1);
        if (progress > 0 && progress < 1) {
          projectiles.push({
            type: "orb",
            x: lerp(baseX + 44, dummyX - 34, progress),
            y: baseY + (index === 0 ? -18 : 18),
            color: "#59cfff"
          });
        }
        addRing(dummyX - 26, dummyY, start + 0.5, "#59cfff", 0.1);
        addHitText(dummyX + 8, dummyY, start + 0.5, "-100", 0.1);
      }
    } else if (character.id === "rengzi") {
      const p = clamp((cycle - 0.24) / 0.5, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "wool", x: lerp(baseX + 45, dummyX - 34, p), y: baseY - 8, rotation: p * 5 });
      }
      addRing(dummyX - 28, dummyY, 0.74, "#e7eef6");
      addHitText(dummyX + 8, dummyY, 0.74, "-200");
    } else if (character.id === "chenjinguo") {
      for (let index = 0; index < 3; index += 1) {
        const start = 0.25 + index * 0.68;
        const out = clamp((cycle - start) / 0.25, 0, 1);
        const back = clamp((cycle - (start + 0.3)) / 0.25, 0, 1);
        if (cycle >= start && cycle <= start + 0.6) {
          charX = lerp(baseX, dummyX - 66, easeOutCubic(out)) - (dummyX - 66 - baseX) * easeInCubic(back);
        }
        addRing(dummyX - 58, dummyY, start + 0.28, "#b28cff");
        addHitText(dummyX - 38, dummyY, start + 0.28, "-100");
      }
      if (cycle > 2.45) {
        charY = baseY + 14 * Math.sin(clamp((cycle - 2.45) / 0.3, 0, 1) * Math.PI / 2);
        const urine = clamp((cycle - 2.85) / 0.7, 0, 1);
        if (urine > 0 && urine < 1) {
          projectiles.push({ type: "urine", x: lerp(charX + 22, dummyX - 30, urine), y: lerp(charY + 16, dummyY, urine), rotation: urine * 3 });
        }
        addRing(dummyX - 28, dummyY, 3.55, "#f5e97f");
      }
    } else if (character.id === "xiaotou") {
      if (cycle < 0.8) {
        lock = 0.35 + Math.sin(now * 0.018) * 0.2;
      } else {
        const out = clamp((cycle - 0.8) / 0.32, 0, 1);
        const back = clamp((cycle - 1.18) / 0.34, 0, 1);
        charX = lerp(baseX, dummyX - 62, easeOutCubic(out)) - (dummyX - 62 - baseX) * easeInCubic(back);
      }
      addRing(dummyX - 54, dummyY, 1.12, "#ff7b7b");
      addHitText(dummyX - 20, dummyY, 1.12, "-250");
    } else if (character.id === "liujin") {
      const p = clamp((cycle - 0.26) / 0.55, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "part", x: lerp(baseX + 44, dummyX - 32, p), y: baseY - 14, rotation: p * 7 });
      }
      addRing(dummyX - 26, dummyY, 0.81, "#b8cad8");
      addHitText(dummyX + 8, dummyY, 0.81, "-200");
      const grandmaX = baseX - 34;
      const grandmaY = baseY + 48;
      ctx.save();
      ctx.beginPath();
      ctx.arc(grandmaX, grandmaY, 15, 0, TAU);
      ctx.fillStyle = "#d9c7ff";
      ctx.fill();
      ctx.strokeStyle = "#8f78b8";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#4d3b68";
      ctx.font = "800 12px 'Noto Sans SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("姥", grandmaX, grandmaY + 1);
      ctx.restore();
    } else if (character.id === "dingding") {
      const out = clamp((cycle - 0.2) / 0.3, 0, 1);
      const back = clamp((cycle - 0.56) / 0.32, 0, 1);
      charX = lerp(baseX, dummyX - 64, easeOutCubic(out)) - (dummyX - 64 - baseX) * easeInCubic(back);
      addRing(dummyX - 54, dummyY, 0.48, "#ffb1d8");
      addHitText(dummyX - 22, dummyY, 0.48, "-200");
      stun = clamp((cycle - 0.52) / 0.8, 0, 1) * (cycle < 1.6 ? 1 : 0);
    } else if (character.id === "laojiang") {
      soldiers = [
        { x: baseX + 96, y: baseY - 62, phase: 0.2 },
        { x: baseX + 126, y: baseY + 60, phase: 0.2 }
      ];
      const shotTimes = [0.72, 1.16];
      shotTimes.forEach((shot, index) => {
        const p = clamp((cycle - shot) / 0.48, 0, 1);
        if (p > 0 && p < 1) {
          projectiles.push({
            type: "bullet",
            x: lerp(soldiers[index].x + 12, dummyX - 30, p),
            y: lerp(soldiers[index].y, dummyY, p),
            rotation: Math.atan2(dummyY - soldiers[index].y, dummyX - 30 - soldiers[index].x)
          });
        }
        addRing(dummyX - 26, dummyY, shot + 0.48, "#ffe27a", 0.02);
        addHitText(dummyX + 6, dummyY, shot + 0.48, "-100", 0.02);
      });
    } else if (character.id === "darun") {
      const p = clamp((cycle - 0.24) / 0.52, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "rice", x: lerp(baseX + 46, dummyX - 34, p), y: baseY - 10, rotation: p * 4 });
      }
      addRing(dummyX - 28, dummyY, 0.76, "#ffe9a8");
      addHitText(dummyX + 8, dummyY, 0.76, "-200");
      poison = clamp((cycle - 0.76) / 0.35, 0, 1) * (cycle < 1.7 ? 1 : 0);
    } else if (character.id === "dagou") {
      const p = clamp((cycle - 0.24) / 0.6, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({
          type: "football",
          x: lerp(baseX + 46, dummyX - 34, p),
          y: lerp(baseY + 20, dummyY + 4, p) - Math.sin(p * Math.PI) * 28,
          rotation: p * 7
        });
      }
      addRing(dummyX - 28, dummyY, 0.84, "#d7f4ff");
      addHitText(dummyX + 8, dummyY, 0.84, "-100");
    } else if (character.id === "chougei") {
      const p = clamp((cycle - 0.22) / 0.5, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "bullet", x: lerp(baseX + 44, dummyX - 28, p), y: baseY - 8, rotation: 0 });
      }
      addRing(dummyX - 26, dummyY, 0.72, "#ffe27a");
      addHitText(dummyX + 8, dummyY, 0.72, "-500 → 100");
      smoke = clamp((cycle - 0.1) / 0.35, 0, 1) * (cycle < 2.3 ? 1 : 0);
    } else if (character.id === "xiaohai") {
      const p = clamp((cycle - 0.24) / 0.5, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "knife", x: lerp(baseX + 44, dummyX - 34, p), y: baseY - 6, rotation: p * 6 });
      }
      addRing(dummyX - 28, dummyY, 0.74, "#e8f4ff");
      addHitText(dummyX + 8, dummyY, 0.74, "-75");
      addHitText(baseX + 10, baseY - 44, 1.1, "+100 金钱", 0.2);
    } else if (character.id === "zc") {
      if (cycle < 0.9) {
        lock = 0.4;
      } else {
        const out = clamp((cycle - 0.9) / 0.3, 0, 1);
        const back = clamp((cycle - 1.35) / 0.34, 0, 1);
        charX = lerp(baseX, dummyX - 58, easeOutCubic(out)) - (dummyX - 58 - baseX) * easeInCubic(back);
      }
      for (let index = 0; index < 3; index += 1) {
        const start = 1.3 + index * 0.22;
        addRing(dummyX - 46, dummyY, start, "#71e08c");
        addHitText(dummyX - 10, dummyY, start, "-50");
      }
    } else if (character.id === "zhaodiao") {
      const p = clamp((cycle - 0.24) / 0.55, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "meatball", x: lerp(baseX + 44, dummyX - 32, p), y: baseY - 8, rotation: p * 4 });
      }
      addRing(dummyX - 28, dummyY, 0.82, "#ff8d8d");
      addHitText(dummyX + 8, dummyY, 0.82, "-200");
    } else if (character.id === "lutou") {
      if (cycle < 0.9) {
        lock = 0.4;
      } else {
        const out = clamp((cycle - 0.9) / 0.3, 0, 1);
        const back = clamp((cycle - 1.3) / 0.34, 0, 1);
        charX = lerp(baseX, dummyX - 58, easeOutCubic(out)) - (dummyX - 58 - baseX) * easeInCubic(back);
      }
      const fly = clamp((cycle - 1.3) / 1.0, 0, 1);
      if (fly > 0 && fly < 1) {
        charY = baseY - Math.sin(fly * Math.PI) * 70;
        charScale = 1 + Math.sin(fly * Math.PI) * 0.18;
      }
      [1.35, 1.7, 2.05].forEach((start, index) => {
        addRing(dummyX - 52, dummyY, start, "#7fd0ff");
        addHitText(dummyX - 6, dummyY, start, `-${[100, 75, 50][index]}`);
      });
    } else if (character.id === "zhubi") {
      const p = clamp((cycle - 0.24) / 0.45, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "spear", x: lerp(baseX + 46, dummyX - 30, p), y: baseY - 6, rotation: 0 });
      }
      addRing(dummyX - 28, dummyY, 0.72, "#d7c27a");
      addHitText(dummyX + 8, dummyY, 0.72, "-200");
    } else if (character.id === "manba") {
      const shield = clamp((cycle - 0.15) / 0.3, 0, 1) * (cycle < 1.6 ? 1 : 0);
      if (shield > 0) {
        rings.push({ x: baseX, y: baseY, progress: clamp((cycle - 0.15) / 1.4, 0, 1), color: "#ba9dff" });
      }
      const p = clamp((cycle - 1.5) / 0.5, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "football", x: lerp(baseX + 40, dummyX - 34, p), y: lerp(baseY + 16, dummyY, p), rotation: p * 7 });
      }
      addRing(dummyX - 28, dummyY, 2.0, "#ba9dff");
      addHitText(dummyX + 8, dummyY, 2.0, "-200");
    } else if (character.id === "liangzi") {
      const p = clamp((cycle - 0.24) / 0.55, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "orb", x: lerp(baseX + 44, dummyX - 34, p), y: baseY - 8, color: "#ff9ad5" });
      }
      addRing(dummyX - 28, dummyY, 0.82, "#ff9ad5");
      addHitText(dummyX + 8, dummyY, 0.82, "-180");
      addHitText(dummyX - 6, dummyY + 40, 1.0, "减速", 0.2);
    } else if (character.id === "supergun") {
      for (let index = 0; index < 4; index += 1) {
        const start = 0.26 + index * 0.1;
        const p = clamp((cycle - start) / 0.45, 0, 1);
        if (p > 0 && p < 1) {
          projectiles.push({ type: "pea", x: lerp(baseX + 46, dummyX - 30, p), y: baseY - 14 + index * 9 });
        }
        addRing(dummyX - 24, dummyY, start + 0.45, "#8dff9d", 0.02);
        addHitText(dummyX + 8, dummyY, start + 0.45, "-10", 0.02);
      }
    } else if (character.id === "shaoye") {
      const p = clamp((cycle - 0.25) / 4.2, 0, 1);
      if (p > 0 && p < 1) {
        rings.push({ x: baseX, y: baseY, progress: p, color: "#c39bff" });
        rings.push({ x: baseX, y: baseY, progress: clamp(p - 0.15, 0, 1), color: "#eeddff" });
      }
      addHitText(baseX, baseY - 82, 0.2, "我嗓门不大！");
      addHitText(dummyX - 6, dummyY, 1.5, "-150");
    } else if (character.id === "jizhang") {
      const p = clamp((cycle - 0.24) / 0.55, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "meatball", x: lerp(baseX + 44, dummyX - 34, p), y: baseY - 8, rotation: p * 4 });
      }
      addRing(dummyX - 28, dummyY, 0.8, "#ffd8c2");
      addHitText(dummyX + 8, dummyY, 0.8, "-200");
      addHitText(baseX, baseY - 80, 0.2, "丸子肉");
    } else if (character.id === "shitou") {
      const p = clamp((cycle - 0.24) / 0.6, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "slipper", x: lerp(baseX + 44, dummyX - 34, p), y: baseY - 8, rotation: p * 6 });
      }
      for (let index = 1; index <= 3; index += 1) {
        const q = clamp((cycle - 0.3 - index * 0.08) / 0.5, 0, 1);
        if (q > 0 && q < 1) {
          rings.push({
            x: lerp(baseX + 44, dummyX - 34, Math.min(0.95, q + index * 0.08)),
            y: baseY - 8,
            progress: q,
            color: "rgba(127, 232, 178, 0.6)"
          });
        }
      }
      addRing(dummyX - 28, dummyY, 0.86, "#c9b27a");
      addHitText(dummyX + 8, dummyY, 0.86, "-200");
      addHitText(baseX, baseY - 80, 0.2, "大臭鞋🩴");
    } else if (character.id === "chushi") {
      const p = clamp((cycle - 0.24) / 0.62, 0, 1);
      if (p > 0 && p < 1) {
        projectiles.push({ type: "basketball", x: lerp(baseX + 44, dummyX - 34, p), y: baseY - 8, rotation: p * 5 });
      }
      addRing(dummyX - 28, dummyY, 0.86, "#7fdca4");
      addHitText(dummyX + 8, dummyY, 0.86, "-200");
      addHitText(dummyX - 8, dummyY + 40, 1.1, "腰间盘突出", 0.2);
      addHitText(baseX, baseY - 80, 0.2, "篮球🏀");
    }

    if (soldiers.length) {
      ctx.save();
      for (const soldier of soldiers) {
        const appear = clamp((cycle - soldier.phase) / 0.25, 0, 1);
        ctx.globalAlpha = appear;
        ctx.fillStyle = "#7ccfff";
        ctx.strokeStyle = "#d5f5ff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(soldier.x - 12, soldier.y - 18, 24, 36, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#063046";
        ctx.font = "900 10px 'Noto Sans SC', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("兵", soldier.x, soldier.y);
      }
      ctx.restore();
    }

    if (smoke > 0) {
      ctx.save();
      ctx.globalAlpha = 0.22 * smoke;
      for (let index = 0; index < 4; index += 1) {
        const angle = now * 0.001 + index * 1.7;
        ctx.beginPath();
        ctx.arc(baseX + Math.cos(angle) * 22, baseY + Math.sin(angle) * 16, 24, 0, TAU);
        ctx.fillStyle = "#c8d8e2";
        ctx.fill();
      }
      ctx.restore();
    }

    drawGalleryDemoDummy(ctx, dummyX, dummyY, stun, poison);

    if (lock > 0) {
      ctx.save();
      ctx.globalAlpha = lock;
      ctx.strokeStyle = "#ff7b7b";
      ctx.setLineDash([7, 7]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(charX + 42, baseY);
      ctx.lineTo(dummyX - 34, dummyY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawGalleryDemoCharacter(ctx, character, charX, charY, charScale);

    for (const projectile of projectiles) {
      drawGalleryDemoProjectile(ctx, projectile);
    }
    for (const ring of rings) {
      drawGalleryDemoRing(ctx, ring.x, ring.y, ring.progress, ring.color);
    }
    for (const text of texts) {
      ctx.save();
      ctx.globalAlpha = text.alpha;
      ctx.fillStyle = "#ffe39a";
      ctx.font = "900 17px 'Bahnschrift', 'Noto Sans SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text.text, text.x, text.y);
      ctx.restore();
    }

    ctx.fillStyle = "rgba(235, 249, 255, 0.72)";
    ctx.font = "800 11px 'Noto Sans SC', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.fillText(`主动 · ${character.active.name}`, 24, height - 20);
    ctx.textAlign = "right";
    ctx.fillText(`实战演示 · ${GALLERY_TYPES[galleryTypeOf(character)]}`, width - 24, height - 20);
  }

  function easeOutCubic(value) {
    return 1 - Math.pow(1 - value, 3);
  }

  function easeInCubic(value) {
    return value * value * value;
  }

  function multiStartState(team, index, size) {
    const lane = (index + 1) / (size + 1);
    const y = FIELD.top + (FIELD.bottom - FIELD.top) * lane;
    const x = team === "red"
      ? FIELD.left + (FIELD.right - FIELD.left) * 0.18
      : FIELD.right - (FIELD.right - FIELD.left) * 0.18;
    const direction = team === "red" ? 1 : -1;
    return {
      x,
      y,
      vx: direction * 250,
      vy: (index % 2 === 0 ? -1 : 1) * (110 + index * 18)
    };
  }

  function towerStartState(team, index, size) {
    const lane = (index + 1) / (size + 1);
    const y = FIELD.top + (FIELD.bottom - FIELD.top) * lane;
    const x = team === "red"
      ? FIELD.left + (FIELD.right - FIELD.left) * 0.2
      : FIELD.right - (FIELD.right - FIELD.left) * 0.2;
    const direction = team === "red" ? 1 : -1;
    return {
      x,
      y,
      vx: direction * 245,
      vy: (index % 2 === 0 ? -1 : 1) * (105 + index * 20)
    };
  }

  function createFighter(characterId, player, options = {}) {
    const character = CHARACTER_MAP.get(characterId) || CHARACTERS[0];
    const teamId = options.team || (player === 1 ? "red" : "blue");
    const teamIndex = Number.isFinite(options.teamIndex) ? options.teamIndex : 0;
    const teamSize = Number.isFinite(options.teamSize) ? options.teamSize : 1;
    const start = game.mode === "tower"
      ? towerStartState(teamId, teamIndex, teamSize)
      : game.mode === "multi" || game.mode === "boss"
        ? multiStartState(teamId, teamIndex, teamSize)
        : startStateFor(player);
    const cooldownMul = Number.isFinite(options.cooldownMul) ? options.cooldownMul : 1;
    const cdFlat = Number.isFinite(options.cdFlat) ? options.cdFlat : 0;
    const maxHp = Number.isFinite(options.maxHp) ? options.maxHp : 1000;
    const skillCooldownMax = Math.max(0.5, character.active.cooldown * cooldownMul - cdFlat);
    // 对局开始时所有角色以随机方向移动，增强随机性
    const startSpeed = Math.hypot(start.vx, start.vy) || 250;
    const startAngle = randomBetween(0, TAU);
    const startVx = Math.cos(startAngle) * startSpeed;
    const startVy = Math.sin(startAngle) * startSpeed;
    return {
      player,
      teamId,
      teamIndex,
      teamSize,
      displayLabel: game.mode === "multi"
        ? `${teamId === "red" ? "R" : "B"}${teamIndex + 1}`
        : game.mode === "tower"
          ? (teamId === "red" ? "P1" : `E${teamIndex + 1}`)
          : `P${player}`,
      displayName: options.name || character.name,
      char: character,
      x: start.x,
      y: start.y,
      vx: startVx,
      vy: startVy,
      baseVx: startVx,
      baseVy: startVy,
      facing: Math.atan2(startVy, startVx),
      r: Number.isFinite(options.radius) ? options.radius : FIGHTER_RADIUS,
      hp: maxHp,
      maxHp,
      cooldownMul,
      cdFlat,
      speedMul: Number.isFinite(options.speedMul) ? options.speedMul : 1,
      durationMul: Number.isFinite(options.durationMul) ? options.durationMul : 1,
      damageMul: Number.isFinite(options.damageMul) ? options.damageMul : 1,
      towerBall: Boolean(options.towerBall),
      towerColor: options.towerColor || character.color,
      towerLight: options.towerLight || character.light,
      towerDark: options.towerDark || character.dark,
      towerGlow: options.towerGlow || character.glow,
      towerBoss: Boolean(options.towerBoss),
      skillCooldown: game.mode === "multi"
        ? 1.15 + teamIndex * 0.25 + (teamId === "blue" ? 0.18 : 0)
        : (player === 1 ? 1.15 : 1.7),
      skillCooldownMax,
      passiveCooldown: 0,
      currentActiveId: character.id,
      jumpRope: 0,
      jumpRopeCooldown: 0,
      drainBuff: 0,
      lowHpStacks: 0,
      dormWatchCooldown: 0,
      dormWatchTimer: 0,
      dormWatchHealTimer: 0,
      dormWatchCompanion: false,
      dormCorpseCooldown: 0,
      dormCorpseTimer: 0,
      dormCorpseHealTimer: 0,
      dormCorpseResumed: false,
      bondB426: false,
      squat: false,
      healTimer: 0,
      urineTimer: 0,
      grandma: character.id === "liujin" ? { hp: 300, maxHp: 300, triggered: false } : null,
      dingdingTriggered: false,
      whip: null,
      soldierPlacements: 0,
      soldierPlacementTimer: 0,
      straitTriggered: false,
      copiedCharacterId: null,
      poison: null,
      bleedTimer: 0,
      bleedTick: 0,
      burnTimer: 0,
      burnTick: 0,
      smokeTimer: 0,
      smokeCooldown: 0,
      smokeSpawnCooldown: 0,
      money: 0,
      weaponStage: 1,
      weaponCooldown: 0,
      sniperLockTimer: 0,
      sniperTarget: null,
      zhaodiaoHits: 0,
      zhaodiaoBuffTimer: 0,
      redWarmTimer: 0,
      stolenSkill: null,
      superflyScale: 1,
      spearOut: false,
      spearReturnTimer: 0,
      manbaDefense: 0,
      manbaRevived: false,
      manbaReviveTimer: 0,
      manbaHitThisDefense: false,
      supergunStack: 0.03,
      supergunInfuse: null,
      zhubiTimer: 25,
      redWarmActive: false,
      revivePending: false,
      dashInvincible: false,
      zcFlungTimer: 0,
      zcFlungSpeed: 0,
      zcFlungAngle: 0,
      knockbackTimer: 0,
      knockbackVx: 0,
      knockbackVy: 0,
      zhubiReflectCooldown: 0,
      zhubiLinChongTimer: 0,
      zhubiLinChongPulse: 0,
      laughTimer: 0,
      laughTick: 0,
      laughTotal: 0,
      dogBiteTimer: 0,
      dogBiteTick: 0,
      danceTimer: 0,
      danceCooldown: 0,
      shaoyeShakeTimer: 0,
      jizhangCasts: 0,
      kfcTimer: 0,
      kfcHits: 0,
      kfcThreshold: 300,
      kfcTriggered: false,
      kfcOriginalMap: null,
      dogCooldown: 0,
      chushiPassiveTimer: 30,
      chushiBonus: 0,
      tripArmed: true,
      stunTimer: 0,
      freezeTimer: 0,
      silenceTimer: 0,
      passiveSealTimer: 0,
      slowTimer: 0,
      slowFactor: 1,
      friesCooldown: 0,
      mapKickCooldown: 0,
      entranceVisible: true,
      hitFlash: 0,
      castFlash: 0,
      dash: null,
      trail: []
    };
  }

  function cooldownFor(fighter, base) {
    return Math.max(0.5, base * (fighter.cooldownMul || 1) - (fighter.cdFlat || 0));
  }

  function passiveCooldownFor(fighter, base) {
    return Math.max(3, base * (fighter.cooldownMul || 1) - (fighter.cdFlat || 0));
  }

  function teamFighters(team) {
    return game.fighters.filter((fighter) => fighter.teamId === team);
  }

  function livingTeamFighters(team) {
    return teamFighters(team).filter((fighter) => fighter.hp > 0);
  }

  function enemyFightersOf(fighter) {
    return game.fighters.filter((item) => (
      item !== fighter && item.hp > 0 && item.teamId !== fighter.teamId
    ));
  }

  function isFriendlyPair(source, target) {
    return Boolean(source && target && source !== target && source.teamId && target.teamId && source.teamId === target.teamId);
  }

  function enemyOf(fighter) {
    const enemies = enemyFightersOf(fighter);
    if (!enemies.length) {
      return null;
    }
    return enemies.sort((a, b) => (
      Math.hypot(a.x - fighter.x, a.y - fighter.y) - Math.hypot(b.x - fighter.x, b.y - fighter.y)
    ))[0];
  }

  function enemySoldiersOf(fighter) {
    return game.soldiers.filter((soldier) => (
      soldier.hp > 0 && soldier.owner.teamId !== fighter.teamId
    ));
  }

  function bossEnemyUnitsOf(fighter) {
    if (game.mode !== "boss" || !game.boss || fighter.teamId !== "red") {
      return [];
    }
    const targets = [];
    for (const unit of game.boss.units) {
      if (!unit.dead && unit.hp > 0) {
        targets.push(unit);
      }
    }
    if (game.boss.warship && game.boss.warship.hp > 0) {
      targets.push(game.boss.warship);
    }
    return targets;
  }

  function primaryTargetFor(fighter) {
    if (game.mode === "boss" && game.boss && fighter.teamId === "red") {
      const boss = game.boss.fighter;
      if (boss && boss.hp > 0) {
        if (game.boss.inArena) {
          return boss;
        }
        const units = bossEnemyUnitsOf(fighter).sort((a, b) => (
          Math.hypot(a.x - fighter.x, a.y - fighter.y) - Math.hypot(b.x - fighter.x, b.y - fighter.y)
        ));
        if (units.length) {
          return units[0];
        }
        return boss;
      }
    }
    return enemyOf(fighter);
  }

  function enemyTargetsFor(fighter) {
    const targets = enemyFightersOf(fighter).slice();
    enemySoldiersOf(fighter).forEach((soldier) => targets.push(soldier));
    bossEnemyUnitsOf(fighter).forEach((unit) => targets.push(unit));
    return targets;
  }

  function targetLabel(target) {
    if (!target) {
      return "无目标";
    }
    if (target.char) {
      return target.char.name;
    }
    if (target.kind === "soldier") {
      return "士兵";
    }
    return "目标";
  }

  function activeInfoFor(fighter) {
    if (fighter.stolenSkill && fighter.stolenSkill.type === "active" && fighter.stolenSkill.timer > 0) {
      const stolenCharacter = CHARACTER_MAP.get(fighter.stolenSkill.id);
      if (stolenCharacter) {
        return {
          id: stolenCharacter.id,
          name: stolenCharacter.active.name,
          cooldown: stolenCharacter.active.cooldown,
          hud: `${stolenCharacter.name}·${stolenCharacter.active.name}`,
          copied: true
        };
      }
    }
    if (fighter.copiedCharacterId) {
      const copiedCharacter = CHARACTER_MAP.get(fighter.copiedCharacterId);
      if (copiedCharacter) {
        return {
          id: copiedCharacter.id,
          name: copiedCharacter.active.name,
          cooldown: copiedCharacter.active.cooldown,
          hud: `${copiedCharacter.name}·${copiedCharacter.active.name}`,
          copied: true
        };
      }
    }
    return {
      id: fighter.char.id,
      name: fighter.char.active.name,
      cooldown: fighter.char.active.cooldown,
      hud: fighter.char.active.hud,
      copied: false
    };
  }

  function clearSetupTimers() {
    setupTimers.forEach((timer) => window.clearTimeout(timer));
    setupTimers = [];
    if (mapCycleTimer) {
      window.clearInterval(mapCycleTimer);
      mapCycleTimer = null;
    }
  }

  function clearEntryTimers() {
    entryTimers.forEach((timer) => window.clearTimeout(timer));
    entryTimers = [];
  }

  function scheduleSetup(callback, delay) {
    const timer = window.setTimeout(callback, delay);
    setupTimers.push(timer);
    return timer;
  }

  function scheduleEntry(callback, delay) {
    const timer = window.setTimeout(callback, delay);
    entryTimers.push(timer);
    return timer;
  }

  function cancelSceneTransition() {
    if (sceneTransitionTimer) {
      window.clearTimeout(sceneTransitionTimer);
      sceneTransitionTimer = null;
    }
    if (sceneTransitionCleanupTimer) {
      window.clearTimeout(sceneTransitionCleanupTimer);
      sceneTransitionCleanupTimer = null;
    }
    if (sceneTransition) {
      sceneTransition.classList.remove("is-active");
      sceneTransition.setAttribute("aria-hidden", "true");
    }
  }

  function playSceneTransition(onCovered, onDone) {
    if (PERF_LITE) {
      if (sceneTransition) {
        sceneTransition.classList.remove("is-active");
        sceneTransition.setAttribute("aria-hidden", "true");
      }
      onCovered();
      onDone();
      return;
    }
    if (!sceneTransition) {
      onCovered();
      onDone();
      return;
    }
    cancelSceneTransition();
    sceneTransition.classList.remove("is-active");
    void sceneTransition.offsetWidth;
    sceneTransition.classList.add("is-active");
    sceneTransition.setAttribute("aria-hidden", "false");
    sceneTransitionTimer = window.setTimeout(() => {
      sceneTransitionTimer = null;
      onCovered();
    }, 360);
    sceneTransitionCleanupTimer = window.setTimeout(() => {
      sceneTransitionCleanupTimer = null;
      sceneTransition.classList.remove("is-active");
      sceneTransition.setAttribute("aria-hidden", "true");
      onDone();
    }, 900);
  }

  function renderSetupCard(element, player, character, teamInfo = null) {
    element.style.setProperty("--fighter", character.color);
    element.style.setProperty("--glow", character.glow);
    element.setAttribute("aria-label", teamInfo ? `${teamInfo.label} ${player}` : `玩家${player} ${character.name}`);
    const eyebrow = teamInfo ? `${teamInfo.label} · ${teamInfo.members.length}人` : `Player ${player} · P${player}`;
    const title = teamInfo ? teamInfo.label : character.name;
    const subtitle = teamInfo
      ? teamInfo.members.map((member) => member.name).join(" / ")
      : `${character.role} · 主动 ${character.active.name}`;
    const badge = teamInfo ? `队伍 ${teamInfo.members.length} 人` : `CD ${character.active.cooldown}s`;
    element.innerHTML = `
      <div class="setup-card-art">${characterVisualHtml(character, "setup-img", "setup-ball")}</div>
      <div class="setup-card-info">
        <p class="eyebrow">${escapeHtml(eyebrow)}</p>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(subtitle)}</p>
        <span class="setup-active">${escapeHtml(badge)}</span>
      </div>
    `;
  }

  function beginBattleSetup() {
    clearSetupTimers();
    clearEntryTimers();
    cancelBattleTransition();
    hideBattleResult();
    game.preludeActive = false;
    game.started = false;
    bettingBar.hidden = true;
    pendingMap = MAPS[Math.floor(Math.random() * MAPS.length)];
    if (game.mode === "multi" && game.teams.red.length && game.teams.blue.length) {
      const redMembers = game.teams.red.map((id) => CHARACTER_MAP.get(id)).filter(Boolean);
      const blueMembers = game.teams.blue.map((id) => CHARACTER_MAP.get(id)).filter(Boolean);
      renderSetupCard(setupP1, 1, redMembers[0], { label: "红队", members: redMembers });
      renderSetupCard(setupP2, 2, blueMembers[0], { label: "蓝队", members: blueMembers });
    } else {
      renderSetupCard(setupP1, 1, selectedCharacter(1));
      renderSetupCard(setupP2, 2, selectedCharacter(2));
    }
    setupP1.style.animation = "none";
    setupP2.style.animation = "none";
    setupVs.style.animation = "none";
    void setupP1.offsetWidth;
    setupP1.style.animation = "";
    setupP2.style.animation = "";
    setupVs.style.animation = "";
    mapRoll.classList.remove("is-revealed");
    mapRollLabel.textContent = "随机分配地图中";
    mapRollName.textContent = "???";
    mapRollDesc.textContent = "地图将决定本局竞技场主题。";
    setupStatus.textContent = "地图确认后自动进入战场";
    showScreen("battle-setup");
    playPreBattleAudio();
    scheduleSetup(() => startMapRoll(), 380);
  }

  function startMapRoll() {
    if (activeScreen !== "battle-setup" || !pendingMap) {
      return;
    }
    let index = 0;
    mapRollLabel.textContent = "随机分配地图中";
    mapCycleTimer = window.setInterval(() => {
      const map = MAPS[index % MAPS.length];
      mapRollName.textContent = map.name;
      index += 1;
    }, 90);
    scheduleSetup(() => {
      if (mapCycleTimer) {
        window.clearInterval(mapCycleTimer);
        mapCycleTimer = null;
      }
      if (activeScreen !== "battle-setup" || !pendingMap) {
        return;
      }
      mapRollLabel.textContent = "本局地图";
      mapRollName.textContent = pendingMap.name;
      mapRollDesc.textContent = pendingMap.desc;
      mapRoll.classList.add("is-revealed");
      const audioWait = preBattleRemainingMs();
      setupStatus.textContent = audioWait > 0
        ? "战斗开始前语音播放中，结束后进入战场"
        : "地图已确认，准备进入战场";
      scheduleSetup(
        () => enterBattleArena(pendingMap),
        Math.max(1750, audioWait + 180)
      );
    }, 1250);
  }

  function resetBattleCamera() {
    battleCamera.x = WORLD.width / 2;
    battleCamera.y = WORLD.height / 2;
    battleCamera.scale = 1;
    battleCamera.targetX = battleCamera.x;
    battleCamera.targetY = battleCamera.y;
    battleCamera.targetScale = 1;
  }

  function setBattleCameraOnFighter(player, scale = 1.85) {
    const fighter = game.fighters.find((item) => item.player === Number(player));
    if (!fighter) {
      return;
    }
    battleCamera.targetX = fighter.x;
    battleCamera.targetY = fighter.y;
    battleCamera.targetScale = scale;
  }

  function setBattleCameraHome() {
    battleCamera.targetX = WORLD.width / 2;
    battleCamera.targetY = WORLD.height / 2;
    battleCamera.targetScale = 1;
  }

  function updateBattleCamera(delta) {
    const smooth = 1 - Math.exp(-Math.max(0, delta) * 9);
    battleCamera.x += (battleCamera.targetX - battleCamera.x) * smooth;
    battleCamera.y += (battleCamera.targetY - battleCamera.y) * smooth;
    battleCamera.scale += (battleCamera.targetScale - battleCamera.scale) * smooth;
    battleCamera.scale = clamp(battleCamera.scale, 1, 2.15);
  }

  function setFighterEntrance(player, visible) {
    const fighter = game.fighters.find((item) => item.player === Number(player));
    if (fighter) {
      fighter.entranceVisible = Boolean(visible);
    }
  }

  function setFighterEntranceTeam(team, visible) {
    for (const fighter of teamFighters(team)) {
      fighter.entranceVisible = Boolean(visible);
    }
  }

  function setBattleCameraOnTeam(team, scale = 1.55) {
    const members = teamFighters(team);
    if (!members.length) {
      return;
    }
    const centerX = members.reduce((sum, fighter) => sum + fighter.x, 0) / members.length;
    const centerY = members.reduce((sum, fighter) => sum + fighter.y, 0) / members.length;
    battleCamera.targetX = centerX;
    battleCamera.targetY = centerY;
    battleCamera.targetScale = scale;
  }

  function enterBattleArena(map) {
    if (activeScreen !== "battle-setup") {
      return;
    }
    clearSetupTimers();
    playSceneTransition(() => {
      if (activeScreen !== "battle-setup") {
        return;
      }
      enterBattleArenaNow(map);
    }, () => {
      if (activeScreen === "battle" && game.preludeActive) {
        startBattleEntrance();
      }
    });
  }

  function enterBattleArenaNow(map) {
    game.map = map;
    showScreen("battle");
    resetBattle();
    game.preludeActive = true;
    game.started = false;
    battleScreen.classList.add("is-prelude");
    resetBattleCamera();
    for (const fighter of game.fighters) {
      fighter.entranceVisible = false;
    }
    bettingBar.hidden = true;
    mapReadout.textContent = map.name;
    battleScreen.style.setProperty("--map-accent", map.accent);
    battleEntryOverlay.classList.remove("is-finished");
    battleEntryOverlay.classList.remove("is-counting");
    battleEntryOverlay.classList.add("is-active");
    battleEntryOverlay.setAttribute("aria-hidden", "false");
    battleEntryCountdown.classList.remove("is-pop", "is-final");
    battleEntryCountdown.textContent = "";
    battleEntryFlash.classList.remove("is-flash");
    battleEntryMap.textContent = `本局地图 · ${map.name}`;
    updateStatus();
    updateBattleHud();
  }

  function flashBattleEntry() {
    battleEntryFlash.classList.remove("is-flash");
    void battleEntryFlash.offsetWidth;
    battleEntryFlash.classList.add("is-flash");
  }

  function showCountdown(text, final = false) {
    battleEntryCountdown.textContent = text;
    battleEntryCountdown.classList.toggle("is-final", final);
    battleEntryCountdown.classList.remove("is-pop");
    void battleEntryCountdown.offsetWidth;
    battleEntryCountdown.classList.add("is-pop");
    if (final) {
      flashBattleEntry();
    }
  }

  function startBattleEntrance() {
    clearEntryTimers();
    scheduleEntry(() => {
      if (activeScreen !== "battle" || !game.preludeActive) {
        return;
      }
      playBattleMusic();
      stopPreBattleAudio();
      const countdown = playCountdownMusic();
      const duration = Math.max(3.2, countdown.duration || 4.2);

      if (PERF_LITE) {
        for (const fighter of game.fighters) {
          fighter.entranceVisible = true;
        }
        setBattleCameraHome();
      } else if (game.mode === "multi") {
        setFighterEntranceTeam("red", true);
        setFighterEntranceTeam("blue", false);
        setBattleCameraHome();
      } else {
        setFighterEntrance(1, true);
        setFighterEntrance(2, false);
        setBattleCameraOnFighter(1);
      }
      showCountdown("3");
      playCountdownBeep(0);
      flashBattleEntry();

      scheduleEntry(() => {
        if (!game.preludeActive) {
          return;
        }
        if (PERF_LITE) {
          for (const fighter of game.fighters) {
            fighter.entranceVisible = true;
          }
          setBattleCameraHome();
        } else if (game.mode === "multi") {
          setFighterEntranceTeam("red", true);
          setFighterEntranceTeam("blue", true);
          setBattleCameraHome();
        } else {
          setFighterEntrance(2, true);
          setBattleCameraOnFighter(2);
        }
        showCountdown("2");
        playCountdownBeep(1);
        flashBattleEntry();
      }, duration * 250);

      scheduleEntry(() => {
        if (!game.preludeActive) {
          return;
        }
        for (const fighter of game.fighters) {
          fighter.entranceVisible = true;
        }
        setBattleCameraHome();
        showCountdown("1");
        playCountdownBeep(2);
      }, duration * 500);

      scheduleEntry(() => {
        if (!game.preludeActive) {
          return;
        }
        for (const fighter of game.fighters) {
          fighter.entranceVisible = true;
        }
        setBattleCameraHome();
        showCountdown("山东开心！", true);
        playCountdownBeep(3);
      }, duration * 750);

      scheduleEntry(finishBattleEntrance, duration * 1000 + 260);
    }, 280);
  }

  function finishBattleEntrance() {
    if (!game.preludeActive || activeScreen !== "battle") {
      return;
    }
    clearEntryTimers();
    game.preludeActive = false;
    game.started = true;
    for (const fighter of game.fighters) {
      fighter.entranceVisible = true;
    }
    resetBattleCamera();
    battleScreen.classList.remove("is-prelude");
    lastFrame = performance.now();
    accumulator = 0;
    battleEntryOverlay.classList.add("is-finished");
    window.setTimeout(() => {
      if (!game.preludeActive) {
        battleEntryOverlay.classList.remove("is-active", "is-finished", "is-counting");
        battleEntryOverlay.setAttribute("aria-hidden", "true");
      }
    }, 420);
    showBettingBar();
    updateStatus();
    updateBattleHud();
    render();
  }

  function cancelBattleTransition() {
    clearSetupTimers();
    clearEntryTimers();
    cancelSceneTransition();
    stopPreBattleAudio();
    stopBossIntroMusic();
    if (musicState.countdownAudio) {
      musicState.countdownAudio.pause();
      musicState.countdownAudio.currentTime = 0;
      musicState.countdownAudio = null;
    }
    if (game.preludeActive) {
      game.preludeActive = false;
      game.started = false;
    }
    stopMusic(true);
    resetBattleCamera();
    for (const fighter of game.fighters) {
      fighter.entranceVisible = true;
    }
    battleScreen.classList.remove("is-prelude");
    battleEntryOverlay.classList.remove("is-active", "is-finished", "is-counting");
    battleEntryOverlay.setAttribute("aria-hidden", "true");
    bettingBar.hidden = true;
  }

  function startBattleNow(p1Id, p2Id, mapId = "classic") {
    if (p1Id && CHARACTER_MAP.has(p1Id)) {
      selectState.picks[1] = p1Id;
    }
    if (p2Id && CHARACTER_MAP.has(p2Id)) {
      selectState.picks[2] = p2Id;
    }
    saveSelection();
    game.mode = "single";
    game.teamSize = 1;
    game.friendlyFire = false;
    game.teams = {
      red: [selectState.picks[1]],
      blue: [selectState.picks[2]]
    };
    resetBattleSpeed();
    cancelBattleTransition();
    game.map = MAP_MAP.get(mapId) || MAP_MAP.get("classic");
    showScreen("battle");
    resetBattle();
    game.preludeActive = false;
    game.started = true;
    battleEntryOverlay.classList.remove("is-active", "is-finished");
    battleEntryOverlay.classList.remove("is-counting");
    battleEntryOverlay.setAttribute("aria-hidden", "true");
    showBettingBar();
    updateStatus();
  }

  function startBossBattle() {
    const count = Math.max(1, Math.min(4, bossState.count));
    game.mode = "boss";
    game.teamSize = count;
    game.friendlyFire = false;
    game.teams = {
      red: bossState.playerIds.slice(0, count),
      blue: [BOSS_JIANG.id]
    };
    resetBattleSpeed();
    cancelBattleTransition();
    game.map = MAP_MAP.get("classic");
    showScreen("battle");
    resetBattle();
    game.preludeActive = true;
    game.started = false;
    battleEntryOverlay.classList.remove("is-active", "is-finished", "is-counting");
    battleEntryOverlay.setAttribute("aria-hidden", "true");
    bettingBar.hidden = true;
    beginBossIntro();
    updateStatus();
  }

  function beginBossIntro() {
    const boss = game.boss && game.boss.fighter;
    if (!boss) {
      game.preludeActive = false;
      game.started = true;
      playBossMusic(1);
      return;
    }
    const entries = [];
    const players = game.fighters.filter((fighter) => fighter.teamId === "red");
    players.forEach((fighter, index) => {
      const to = { x: fighter.x, y: fighter.y };
      const from = { x: -260 - index * 90, y: fighter.y };
      fighter.x = from.x;
      fighter.y = from.y;
      fighter.vx = 0;
      fighter.vy = 0;
      fighter.entranceVisible = true;
      entries.push({ fighter, from, to, delay: 0.9 + index * 0.55, duration: 0.72 });
    });
    const bossTo = { x: FIELD.right - 110, y: FIELD.bottom - 110 };
    const bossFrom = { x: WORLD.width + 280, y: bossTo.y };
    boss.x = bossFrom.x;
    boss.y = bossFrom.y;
    boss.vx = 0;
    boss.vy = 0;
    boss.entranceVisible = true;
    const lastDelay = entries.length ? entries[entries.length - 1].delay + entries[entries.length - 1].duration : 0;
    game.bossIntro = {
      active: true,
      time: 0,
      boss,
      bossFrom,
      bossTo,
      bossDuration: 1.25,
      players: entries,
      entranceEnd: Math.max(1.25, lastDelay) + 0.2,
      counting: false,
      countdownTimer: 0,
      countdownStep: -1,
      countdownText: ""
    };
    battleScreen.classList.add("is-prelude");
    playBossIntroMusic();
  }

  function updateBossIntro(delta) {
    const intro = game.bossIntro;
    if (!intro) {
      return;
    }
    intro.time += delta;
    const bossProgress = clamp(intro.time / intro.bossDuration, 0, 1);
    intro.boss.x = lerp(intro.bossFrom.x, intro.bossTo.x, easeOutCubic(bossProgress));
    intro.boss.y = lerp(intro.bossFrom.y, intro.bossTo.y, bossProgress);
    intro.boss.vx = 0;
    intro.boss.vy = 0;
    for (const item of intro.players) {
      const progress = clamp((intro.time - item.delay) / item.duration, 0, 1);
      item.fighter.x = lerp(item.from.x, item.to.x, easeOutCubic(progress));
      item.fighter.y = lerp(item.from.y, item.to.y, easeOutCubic(progress));
      item.fighter.vx = 0;
      item.fighter.vy = 0;
    }
    if (!intro.counting) {
      if (intro.time >= intro.entranceEnd && bossIntroMusicRemainingMs() <= 0) {
        intro.counting = true;
        intro.countdownTimer = 0;
        intro.countdownStep = -1;
        stopBossIntroMusic();
        playBossMusic(1);
      }
      return;
    }
    intro.countdownTimer += delta;
    const steps = [0, 0.75, 1.5, 2.25];
    const labels = ["3", "2", "1", "开始！"];
    let step = intro.countdownStep;
    while (step + 1 < steps.length && intro.countdownTimer >= steps[step + 1]) {
      step += 1;
      playCountdownBeep(step);
    }
    if (step !== intro.countdownStep) {
      intro.countdownStep = step;
      intro.countdownText = labels[step] || "";
    }
    if (intro.countdownTimer >= 2.9) {
      finishBossIntro();
    }
  }

  function finishBossIntro() {
    const intro = game.bossIntro;
    if (!intro) {
      return;
    }
    game.bossIntro = null;
    game.preludeActive = false;
    game.started = true;
    intro.boss.x = intro.bossTo.x;
    intro.boss.y = intro.bossTo.y;
    for (const item of intro.players) {
      item.fighter.x = item.to.x;
      item.fighter.y = item.to.y;
      item.fighter.vx = item.fighter.baseVx || 0;
      item.fighter.vy = item.fighter.baseVy || 0;
    }
    for (const fighter of game.fighters) {
      fighter.entranceVisible = true;
    }
    battleScreen.classList.remove("is-prelude");
    stopPreBattleAudio();
    stopBossIntroMusic();
    lastFrame = performance.now();
    accumulator = 0;
    updateStatus();
    updateBattleHud();
    render();
  }

  function drawBossIntroCountdown(intro) {
    if (!intro.countdownText) {
      return;
    }
    const local = intro.countdownTimer - intro.countdownStep * 0.75;
    const scale = 1 + Math.max(0, 0.3 - local) * 0.9;
    ctx.save();
    ctx.translate(WORLD.width / 2, WORLD.height / 2);
    ctx.scale(scale, scale);
    ctx.font = `900 96px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 14;
    ctx.strokeStyle = "rgba(4, 10, 18, 0.82)";
    ctx.strokeText(intro.countdownText, 0, 0);
    ctx.fillStyle = "#ffe39a";
    ctx.fillText(intro.countdownText, 0, 0);
    ctx.restore();
  }

  function startMultiBattleNow(red, blue, friendlyFire = false, mapId = "classic") {
    if (!red.length || red.length !== blue.length) {
      return;
    }
    game.mode = "multi";
    game.teamSize = red.length;
    game.friendlyFire = Boolean(friendlyFire);
    game.teams = { red: red.slice(), blue: blue.slice() };
    resetBattleSpeed();
    cancelBattleTransition();
    game.map = MAP_MAP.get(mapId) || MAP_MAP.get("classic");
    showScreen("battle");
    resetBattle();
    game.preludeActive = false;
    game.started = true;
    battleEntryOverlay.classList.remove("is-active", "is-finished", "is-counting");
    battleEntryOverlay.setAttribute("aria-hidden", "true");
    showBettingBar();
    updateStatus();
  }

  function startBattle(p1Id, p2Id) {
    if (p1Id && CHARACTER_MAP.has(p1Id)) {
      selectState.picks[1] = p1Id;
    }
    if (p2Id && CHARACTER_MAP.has(p2Id)) {
      selectState.picks[2] = p2Id;
    }
    saveSelection();
    game.mode = "single";
    game.teamSize = 1;
    game.friendlyFire = false;
    game.teams = {
      red: [selectState.picks[1]],
      blue: [selectState.picks[2]]
    };
    resetBattleSpeed();
    beginBattleSetup();
  }

  function restartCurrentBattle() {
    cancelBattleTransition();
    resetBattle();
    game.preludeActive = false;
    game.started = true;
    showBettingBar();
    playBattleMusic();
    updateStatus();
  }

  const DORM_BOND_IDS = ["jige", "rengzi", "lutou", "zhaodiao"];
  const DORM_CORPSE_IDS = new Set(["lutou", "zhaodiao", "jige", "rengzi"]);

  function applyCharacterBonds() {
    if (game.mode !== "multi") {
      return;
    }
    for (const teamId of ["red", "blue"]) {
      const team = game.fighters.filter((fighter) => fighter.teamId === teamId);
      const ids = new Set(team.map((fighter) => fighter.char.id));
      if (!DORM_BOND_IDS.every((id) => ids.has(id))) {
        continue;
      }
      for (const fighter of team) {
        fighter.maxHp += 200;
        fighter.hp += 200;
        fighter.speedMul = (fighter.speedMul || 1) * 1.1;
        fighter.bondB426 = true;
        addFloatingText(fighter.x, fighter.y - 100, "B426", "#9dffc0", 18, 1.2);
      }
      addSkillBanner("B426 羁绊", "#9dffc0", 1);
    }
  }

  function initDormMechanics() {
    game.dormCorpse = null;
    if (!game.map || game.map.id !== "dorm") {
      return;
    }
    for (const fighter of game.fighters) {
      if (fighter.char.id === "lutou") {
        fighter.dormWatchCooldown = 3;
      }
    }
    const corpseFighters = game.fighters.filter((fighter) => DORM_CORPSE_IDS.has(fighter.char.id));
    if (corpseFighters.length >= 2) {
      for (const fighter of corpseFighters) {
        fighter.dormCorpseCooldown = 3;
      }
    }
  }

  function resetBattle() {
    applyWorldDimensions(true);
    game.fighters = [];
    game.boss = null;
    game.bossIntro = null;
    if (game.bossVictory && game.bossVictory.music) {
      try {
        game.bossVictory.music.pause();
      } catch (error) {
        // ignore audio errors
      }
    }
    game.bossVictory = null;
    if (game.mode === "tower") {
      const playerId = towerState.playerId || "jige";      const player = createFighter(playerId, 1, {
        team: "red",
        teamIndex: 0,
        teamSize: 1,
        maxHp: 1000 + towerState.buffs.hp,
        cooldownMul: 1 - towerState.buffs.cdPercent,
        cdFlat: towerState.buffs.cdFlat,
        speedMul: 1 + towerState.buffs.speed,
        durationMul: 1 + towerState.buffs.duration
      });
      game.fighters.push(player);
      const enemies = towerState.enemies.length ? towerState.enemies : generateTowerEnemies(towerState.floor);
      towerState.enemies = enemies;
      enemies.forEach((enemy, index) => {
        const fighter = createFighter(enemy.charId, 2 + index, {
          team: "blue",
          teamIndex: index,
          teamSize: enemies.length,
          maxHp: enemy.maxHp,
          damageMul: enemy.damageMul,
          cooldownMul: enemy.cooldownMul,
          radius: enemy.radius,
          towerBall: !enemy.boss,
          towerColor: enemy.color,
          towerLight: enemy.light,
          towerDark: enemy.dark,
          towerGlow: enemy.glow,
          towerBoss: enemy.boss,
          name: enemy.name
        });
        fighter.displayName = enemy.name;
        fighter.towerEnemy = enemy;
        game.fighters.push(fighter);
      });
    } else if (game.mode === "boss") {
      const count = Math.max(1, Math.min(4, bossState.count));
      const ids = game.teams.red.length ? game.teams.red : bossState.playerIds.slice(0, count);
      ids.forEach((characterId, index) => {
        game.fighters.push(createFighter(characterId, index + 1, {
          team: "red",
          teamIndex: index,
          teamSize: count,
          maxHp: 1200
        }));
      });
      const bossHp = 3000 + (count - 1) * 1000;
      const boss = createFighter(BOSS_JIANG.id, 4, {
        team: "blue",
        teamIndex: 0,
        teamSize: 1,
        maxHp: bossHp,
        radius: 72,
        damageMul: 1.15
      });
      boss.x = FIELD.right - 120;
      boss.y = FIELD.bottom - 120;
      boss.vx = -20;
      boss.vy = 0;
      boss.displayName = BOSS_JIANG.name;
      boss.displayLabel = "BOSS";
      game.fighters.push(boss);
      game.bossMaxHp = bossHp;
      game.bossPhase = 1;
      game.bossPlayerCount = count;
      initBossState(boss, count, bossHp);
    } else if (game.mode === "multi") {
      let player = 1;
      game.teams.red.forEach((characterId, index) => {
        game.fighters.push(createFighter(characterId, player, {
          team: "red",
          teamIndex: index,
          teamSize: game.teamSize
        }));
        player += 1;
      });
      game.teams.blue.forEach((characterId, index) => {
        game.fighters.push(createFighter(characterId, player, {
          team: "blue",
          teamIndex: index,
          teamSize: game.teamSize
        }));
        player += 1;
      });
    } else {
      const redId = game.teams.red[0] || selectState.picks[1];
      const blueId = game.teams.blue[0] || selectState.picks[2];
      game.teams = { red: [redId], blue: [blueId] };
      game.fighters = [
        createFighter(redId, 1, { team: "red", teamIndex: 0, teamSize: 1 }),
        createFighter(blueId, 2, { team: "blue", teamIndex: 0, teamSize: 1 })
      ];
    }
    game.projectiles = [];
    game.drains = [];
    game.airdrops = [];
    game.smokePools = [];
    game.soldiers = [];
    game.footballs = [];
    game.lightWaves = [];
    game.dogs = [];
    game.chickens = [];
    game.straits = [];
    game.scheduledActions = [];
    game.particles = [];
    game.shockwaves = [];
    game.floatingTexts = [];
    game.banners = [];
    game.elapsed = 0;
    game.paused = false;
    game.over = false;
    game.winner = null;
    game.winnerTeam = null;
    game.endCuePlayed = false;
    game.bossResultMusicPlayed = false;
    game.resultTimer = 0;
    game.resultShown = false;
    game.timeLimitReached = false;
    game.bossPhase = 1;
    game.preludeActive = false;
    game.started = true;
    game.betPick = null;
    game.betSettled = false;
    game.playgroundSweepCooldown = 0;
    game.playgroundSweepArmed = true;
    game.mapEasterCooldown = 0;
    game.autoCast = true;
    game.fps = 0;
    accumulator = 0;
    lastFrame = performance.now();
    battleScreen.classList.remove("is-prelude");
    resetBattleCamera();
    for (const fighter of game.fighters) {
      fighter.friesCooldown = 0;
      fighter.mapKickCooldown = 0;
      fighter.entranceVisible = true;
    }
    applyCharacterBonds();
    initDormMechanics();
    hideBattleResult();
    resetBettingState();
    resultBet.textContent = "";
    battleEntryOverlay.classList.remove("is-active", "is-finished");
    battleEntryOverlay.classList.remove("is-counting");
    battleEntryOverlay.setAttribute("aria-hidden", "true");
    mapReadout.textContent = game.map.name;
    battleScreen.style.setProperty("--map-accent", game.map.accent);
    battleEntryMap.textContent = `本局地图 · ${game.map.name}`;
    buildBattleHud();
    updateStatus();
    updateBattleHud();
    updateHudText();
    updateBattleSpeedUI();
    render();
  }

  function resetBattleField() {
    game.boss = null;
    game.bossIntro = null;
    if (game.bossVictory && game.bossVictory.music) {
      try {
        game.bossVictory.music.pause();
      } catch (error) {
        // ignore audio errors
      }
    }
    game.bossVictory = null;
    game.bossPhase = 1;
    game.projectiles = [];
    game.drains = [];
    game.airdrops = [];
    game.smokePools = [];
    game.soldiers = [];
    game.footballs = [];
    game.lightWaves = [];
    game.dogs = [];
    game.chickens = [];
    game.straits = [];
    if (game.map && game.map.id === "kfc") {
      game.map = MAP_MAP.get("classic");
    }
    game.particles = [];
    game.shockwaves = [];
    game.floatingTexts = [];
    game.banners = [];
    game.scheduledActions = [];
    game.preludeActive = false;
    game.over = false;
    game.paused = false;
    game.winner = null;
    game.winnerTeam = null;
    stopPreBattleAudio();
    stopBossIntroMusic();
    resetBattleCamera();
    if (battleScreen) {
      battleScreen.classList.remove("is-prelude");
    }
  }

  function buildBattleHud() {
    if (game.fighters.length < 2) {
      battleHud.innerHTML = "";
      return;
    }

    if (game.mode === "multi" || game.mode === "tower" || game.mode === "boss") {
      const red = teamFighters("red").sort((a, b) => a.teamIndex - b.teamIndex);
      const blue = teamFighters("blue").sort((a, b) => a.teamIndex - b.teamIndex);
      const redTitle = game.mode === "tower" ? "挑战者" : game.mode === "boss" ? "挑战者" : "红队";
      const blueTitle = game.mode === "tower" ? (game.towerBoss ? "BOSS" : "敌人") : game.mode === "boss" ? "BOSS" : "蓝队";
      battleHud.innerHTML = `
        <div class="team-hud red">
          <div class="team-hud-title"><b>${redTitle}</b><span>${red.length} 人</span></div>
          <div class="team-hud-grid">${red.map(multiHudCard).join("")}</div>
        </div>
        <div class="hud-vs">VS</div>
        <div class="team-hud blue">
          <div class="team-hud-title"><b>${blueTitle}</b><span>${blue.length} 人</span></div>
          <div class="team-hud-grid">${blue.map(multiHudCard).join("")}</div>
        </div>
      `;
      legendP1.textContent = redTitle;
      legendP2.textContent = blueTitle;
      document.querySelector(".legend .dot.p1").style.background = "#ff6b6b";
      document.querySelector(".legend .dot.p2").style.background = "#62a8ff";
      return;
    }

    battleHud.innerHTML = [
      battleHudHtml(game.fighters[0]),
      '<div class="hud-vs">VS</div>',
      battleHudHtml(game.fighters[1])
    ].join("");

    legendP1.textContent = `P1 ${game.fighters[0].char.name}`;
    legendP2.textContent = `P2 ${game.fighters[1].char.name}`;
    document.querySelector(".legend .dot.p1").style.background = game.fighters[0].char.color;
    document.querySelector(".legend .dot.p2").style.background = game.fighters[1].char.color;
  }

  function multiHudCard(fighter) {
    const character = fighter.char;
    const color = fighter.towerBall ? fighter.towerColor : character.color;
    const glow = fighter.towerBall ? fighter.towerGlow : character.glow;
    const name = fighter.displayName || character.name;
    return `
      <div class="multi-hud-card ${fighter.towerBoss ? "is-boss" : ""}" data-hud-player="${fighter.player}" style="--fighter: ${color}; --glow: ${glow};">
        <span class="multi-hud-tag">${fighter.displayLabel}</span>
        <div class="multi-hud-body">
          <div class="multi-hud-name">${escapeHtml(name)}</div>
          <div class="multi-hud-hp"><i data-hud-hp></i></div>
          <div class="multi-hud-meta"><span data-hud-cd>准备中</span><span data-hud-passive></span></div>
          <div class="multi-hud-cd"><i data-hud-fill></i></div>
        </div>
      </div>
    `;
  }

  function battleHudHtml(fighter) {
    const character = fighter.char;
    return `
      <div class="hud-fighter p${fighter.player}" data-hud-player="${fighter.player}" style="--fighter: ${character.color}; --glow: ${character.glow};">
        <div class="hud-portrait">${characterVisualHtml(character, "", "hud-ball")}</div>
        <div class="hud-main">
          <div class="hud-title-line">
            <span>P${fighter.player} · ${escapeHtml(character.name)}</span>
            <b data-hud-skill>${escapeHtml(character.active.name)}</b>
          </div>
          <div class="hud-skill-line">
            <strong data-hud-skill-hint>${escapeHtml(character.active.hud)}</strong>
            <em data-hud-cd>准备中</em>
          </div>
          <div class="hud-cd-track"><i data-hud-fill></i></div>
          <div class="hud-skill-line">
            <span class="hud-passive" data-hud-passive>被动加载中</span>
            <em data-hud-state></em>
          </div>
        </div>
      </div>
    `;
  }

  function passiveStatus(fighter) {
    if (fighter.towerBall) {
      return "";
    }
    switch (fighter.char.id) {
      case "jige":
        if (fighter.passiveCooldown > 0) {
          return `味还中冷却 ${Math.ceil(fighter.passiveCooldown)}s`;
        }
        if (fighter.drainBuff > 0) {
          return `地漏强化 +${fighter.drainBuff}`;
        }
        return "味还中 50% · 就绪";
      case "rengzi":
        if (fighter.jumpRope > 0) {
          return `跳绳中 ${fighter.jumpRope.toFixed(1)}s`;
        }
        if (fighter.jumpRopeCooldown > 0) {
          return `跳绳冷却 ${Math.ceil(fighter.jumpRopeCooldown)}s`;
        }
        return "碰撞触发 · 就绪";
      case "xiaotou":
        return fighter.lowHpStacks > 0
          ? `残血增伤 +${fighter.lowHpStacks * 100}`
          : "生命 < 500 开始增伤";
      case "liujin":
        if (!fighter.grandma || fighter.grandma.hp <= 0) {
          return fighter.grandma && fighter.grandma.triggered ? "姥姥已倒下 · 对吗?!!已触发" : "姥姥已倒下";
        }
        return `姥姥 ${Math.ceil(fighter.grandma.hp)} / 300 · 分担50`;
      case "chenjinguo":
        if (fighter.squat) {
          return `开大 · 3.5秒+75 · 尿滴 ${Math.max(0, fighter.urineTimer).toFixed(1)}s`;
        }
        return "开大：每2秒+75 / 3.5秒💧";
      case "dingding":
        return fighter.dingdingTriggered ? "甲沟炎已触发 · 减速 + 每秒-10" : "甲沟炎 15% · 需肉身相撞";
      case "laojiang": {
        const count = game.soldiers.filter((soldier) => soldier.owner === fighter && soldier.hp > 0).length;
        const coupon = Math.ceil(fighter.goldCouponCooldown || 0);
        return `士兵 ${count} 个 · 金圆券${coupon > 0 ? ` ${coupon}s` : " 就绪"}`;
      }
      case "darun":
        if (fighter.copiedCharacterId) {
          const copied = CHARACTER_MAP.get(fighter.copiedCharacterId);
          return `学舌就绪：${copied ? copied.active.name : "未知"}`;
        }
        if (fighter.passiveCooldown > 0) {
          return `学舌冷却 ${Math.ceil(fighter.passiveCooldown)}s`;
        }
        return "学舌待命";
      case "dagou": {
        const football = findFootball(fighter);
        const ballState = football
          ? (football.speed > 0 ? `足球滚动中 · ${Math.ceil(football.speed)}` : "足球已停下")
          : "足球未生成";
        const tripState = fighter.passiveCooldown > 0
          ? `绊倒CD ${Math.ceil(fighter.passiveCooldown)}s`
          : "绊倒就绪";
        return `${ballState} · ${tripState}`;
      }
      case "chougei":
        if (fighter.smokeTimer > 0) {
          return `烟雾中 ${fighter.smokeTimer.toFixed(1)}s`;
        }
        return `烟雾冷却 ${Math.ceil(Math.max(0, fighter.smokeCooldown))}s`;
      case "zhubi":
        if (fighter.zhubiLinChongTimer > 0) {
          return `林冲 ${fighter.zhubiLinChongTimer.toFixed(1)}s`;
        }
        return fighter.zhubiReflectCooldown > 0
          ? `反弹CD ${Math.ceil(fighter.zhubiReflectCooldown)}s`
          : "林冲反弹就绪";
      default:
        return "被动";
    }
  }

  function updateBattleHud() {
    if (game.fighters.length < 2) {
      return;
    }

    for (const fighter of game.fighters) {
      const card = battleHud.querySelector(`[data-hud-player="${fighter.player}"]`);
      if (!card) {
        continue;
      }

      const active = activeInfoFor(fighter);
      const maxCooldown = Math.max(0.01, fighter.skillCooldownMax || active.cooldown);
      const cd = Math.max(0, fighter.skillCooldown);
      const progress = clamp(1 - cd / maxCooldown, 0, 1);
      const fill = card.querySelector("[data-hud-fill]");
      const cdText = card.querySelector("[data-hud-cd]");
      const stateText = card.querySelector("[data-hud-state]");
      const passive = card.querySelector("[data-hud-passive]");
      const skillName = card.querySelector("[data-hud-skill]");
      const skillHint = card.querySelector("[data-hud-skill-hint]");
      const hpFill = card.querySelector("[data-hud-hp]");

      if (hpFill) {
        hpFill.style.width = `${clamp(fighter.hp / fighter.maxHp, 0, 1) * 100}%`;
      }

      if (fill) {
        fill.style.width = `${progress * 100}%`;
      }
      if (skillName) {
        skillName.textContent = active.name;
      }
      if (skillHint) {
        skillHint.textContent = active.hud;
      }
      if (cdText) {
        if (game.over) {
          cdText.textContent = "对局结束";
        } else if (fighter.stunTimer > 0) {
          cdText.textContent = "控制中";
        } else if (fighter.whip) {
          cdText.textContent = "甲沟炎";
        } else if (fighter.dash) {
          cdText.textContent = "释放中";
        } else if (cd > 0.05) {
          cdText.textContent = `${cd.toFixed(1)}s`;
        } else {
          cdText.textContent = "就绪";
        }
      }
      if (stateText) {
        let state = fighter.hp <= 0 ? "倒下" : `${Math.ceil(fighter.hp)} HP`;
        if (fighter.stunTimer > 0) {
          state += " · 眩晕";
        } else if (fighter.silenceTimer > 0) {
          state += " · 封印";
        }
        if (fighter.poison) {
          state += " · 毒";
        }
        stateText.textContent = state;
      }
      if (passive) {
        passive.textContent = passiveStatus(fighter);
      }
      const friesText = card.querySelector("[data-hud-fries]");
      if (friesText) {
        friesText.textContent = fighter.friesCooldown > 0
          ? `${fighter.friesCooldown.toFixed(1)}s`
          : "就绪";
      }
    }
  }

  function updateStatus() {
    const paused = game.paused && !game.over;
    const preparing = game.preludeActive;
    statusPill.classList.toggle("is-paused", paused || game.over || preparing);
    statusText.textContent = game.over
      ? "对局结束"
      : preparing ? "准备中" : game.paused ? "已暂停" : "自动对战中";
    pauseBtn.textContent = game.paused ? "继续" : "暂停";
    pauseBtn.setAttribute("aria-pressed", String(game.paused));
    pauseBtn.disabled = game.over || preparing;
  }

  function setPaused(paused) {
    if (game.over || game.preludeActive) {
      return;
    }
    game.paused = Boolean(paused);
    accumulator = 0;
    updateStatus();
  }

  function addSparks(x, y, color, count, power) {
    if (!settings.effects) {
      return;
    }
    for (let index = 0; index < count; index += 1) {
      const angle = randomBetween(0, TAU);
      const speed = randomBetween(power * 0.28, power);
      const life = randomBetween(0.22, 0.52);
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: randomBetween(1.6, 3.5),
        life,
        maxLife: life,
        color
      });
    }
  }

  function addShockwave(x, y, color, maxRadius, width = 2) {
    if (!settings.effects) {
      return;
    }
    game.shockwaves.push({
      x,
      y,
      radius: 8,
      maxRadius,
      life: 0.34,
      maxLife: 0.34,
      color,
      width
    });
  }

  function addFloatingText(x, y, text, color, size = 20, life = 0.95, kind = "status") {
    game.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      kind,
      life,
      maxLife: life,
      vx: randomBetween(-12, 12),
      vy: -38
    });
    if (game.floatingTexts.length > 90) {
      game.floatingTexts.splice(0, game.floatingTexts.length - 90);
    }
  }

  function addSkillBanner(text, color, player) {
    const fighter = game.fighters.find((item) => item.player === Number(player));
    const bannerText = fighter && fighter.towerBall ? "小球技能" : text;
    game.banners.push({
      text: bannerText,
      color,
      player,
      life: 1.45,
      maxLife: 1.45
    });
    if (game.banners.length > 2) {
      game.banners.shift();
    }
  }

  function scheduleAction(delay, callback) {
    game.scheduledActions.push({
      at: game.elapsed + Math.max(0, delay),
      callback
    });
  }

  function runScheduledActions() {
    const due = [];
    game.scheduledActions = game.scheduledActions.filter((action) => {
      if (action.at <= game.elapsed) {
        due.push(action);
        return false;
      }
      return true;
    });
    due.forEach((action) => {
      try {
        action.callback();
      } catch (error) {
        // A scheduled effect from a finished character should not break the battle.
      }
    });
  }

  function isSkillDamage(meta) {
    return Boolean(meta && (meta.kind === "melee" || meta.kind === "projectile"));
  }

  function isSmokeProtected(fighter) {
    return false;
  }

  function applyStun(fighter, duration, freezeCooldowns, source, options = {}) {
    if (!fighter || fighter.hp <= 0) {
      return;
    }
    if (game.mode === "tower" && fighter.teamId === "blue") {
      duration *= 1 + towerState.buffs.duration;
    }
    const sealActive = options.sealActive !== false;
    const sealPassive = options.sealPassive !== false;
    const cancelSkills = options.cancelSkills !== false;
    const stopVelocity = options.stopVelocity !== false;

    fighter.stunTimer = Math.max(fighter.stunTimer, duration);
    if (sealActive) {
      fighter.silenceTimer = Math.max(fighter.silenceTimer, duration);
    }
    if (sealPassive) {
      fighter.passiveSealTimer = Math.max(fighter.passiveSealTimer, duration);
    }
    if (freezeCooldowns) {
      fighter.freezeTimer = Math.max(fighter.freezeTimer, duration);
    }
    if (cancelSkills) {
      fighter.dash = null;
      fighter.whip = null;
    }
    if (stopVelocity) {
      fighter.vx = 0;
      fighter.vy = 0;
    }
    addFloatingText(
      fighter.x,
      fighter.y - 76,
      freezeCooldowns ? "眩晕" : "绊倒",
      "#ffe39a",
      24,
      1.15
    );
    addShockwave(fighter.x, fighter.y, "#ffe39a", 78, 2);
    if (source) {
      addSparks(fighter.x, fighter.y, source.char.color, 8, 150);
    }
  }

  function applyLockSeal(fighter, duration) {
    if (!fighter || fighter.hp <= 0) {
      return;
    }
    if (game.mode === "tower" && fighter.teamId === "blue") {
      duration *= 1 + towerState.buffs.duration;
    }
    fighter.silenceTimer = Math.max(fighter.silenceTimer, duration);
    addFloatingText(fighter.x, fighter.y - 78, "锁定 · 封印技能", "#bfffe0", 18, 1.0);
  }

  function canCastSkill(fighter) {
    if (fighter.char && fighter.char.id === "boss_jiang") {
      return false;
    }
    return !game.over
      && fighter.hp > 0
      && !fighter.dash
      && !fighter.whip
      && fighter.stunTimer <= 0
      && fighter.silenceTimer <= 0
      && fighter.laughTimer <= 0
      && fighter.dogBiteTimer <= 0
      && fighter.dormWatchTimer <= 0
      && fighter.dormCorpseTimer <= 0;
  }

  function addStatusText(fighter, text, color) {
    addFloatingText(fighter.x, fighter.y - 68, text, color || "#ffffff", 18, 1.0);
  }

  function placeSoldier(fighter, silent = false) {
    if (game.over || fighter.hp <= 0) {
      return;
    }
    const current = game.soldiers.filter((soldier) => soldier.hp > 0 && soldier.owner === fighter);
    if (current.length >= 4) {
      const oldest = current[0];
      oldest.hp = 0;
      addFloatingText(oldest.x, oldest.y - 32, "士兵销毁", "#8fc8ff", 14, 0.9);
    }
    const angle = current.length * 2.399963;
    const radius = 52 + (current.length % 3) * 12;
    const soldierX = clamp(fighter.x + Math.cos(angle) * radius, FIELD.left + 24, FIELD.right - 24);
    const soldierY = clamp(fighter.y + Math.sin(angle) * radius, FIELD.top + 24, FIELD.bottom - 24);
    game.soldiers.push({
      kind: "follower",
      id: `soldier-${Math.random().toString(36).slice(2, 9)}`,
      owner: fighter,
      x: soldierX,
      y: soldierY,
      r: 22,
      hp: 30,
      maxHp: 30,
      fireTimer: 5,
      angle,
      radius,
      activeId: fighter.currentActiveId || "laojiang",
      color: "#9bd9ff"
    });
    if (!silent) {
      addFloatingText(soldierX, soldierY - 54, "士兵🥶", "#bde8ff", 19, 1.0);
      addShockwave(soldierX, soldierY, "#8fd0ff", 58, 2);
    }
  }

  function findFootball(fighter) {
    return game.footballs.find((football) => football.owner === fighter) || null;
  }

  function startChenSquat(fighter) {
    if (game.over || fighter.hp <= 0) {
      return;
    }

    fighter.dash = null;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.squat = true;
    fighter.healTimer = 3.5;
    fighter.urineTimer = 3.5;
    fighter.skillCooldown = cooldownFor(fighter, fighter.char.active.cooldown);
    fighter.skillCooldownMax = cooldownFor(fighter, fighter.char.active.cooldown);
    addSkillBanner("开大", fighter.char.color, fighter.player);
    addFloatingText(fighter.x, fighter.y - 76, "开大 · 蹲坑", fighter.char.light, 23, 1.4);
    addShockwave(fighter.x, fighter.y, "#ffb777", 82, 2.5);
  }

  function castJige(fighter) {
    const target = enemyOf(fighter);
    if (!target) {
      return;
    }

    const bonus = fighter.drainBuff;
    const damage = 100 + bonus;
    const baseAngle = Math.atan2(target.y - fighter.y, target.x - fighter.x);
    const gap = 22;

    for (const side of [-1, 1]) {
      const angle = baseAngle + side * 0.12;
      const offsetX = Math.cos(baseAngle + Math.PI / 2) * gap * side;
      const offsetY = Math.sin(baseAngle + Math.PI / 2) * gap * side;
      spawnProjectile(fighter, target, "drain", {
        x: fighter.x + Math.cos(baseAngle) * 52 + offsetX,
        y: fighter.y + Math.sin(baseAngle) * 52 + offsetY,
        angle,
        speed: 385,
        damage
      });
    }

    if (bonus > 0) {
      addFloatingText(fighter.x, fighter.y - 72, `地漏强化 +${bonus}`, fighter.char.light, 18, 1.1);
      fighter.drainBuff = 0;
    }
  }

  function castRengzi(fighter) {
    const target = enemyOf(fighter);
    if (!target) {
      return;
    }

    const angle = Math.atan2(target.y - fighter.y, target.x - fighter.x);
    spawnProjectile(fighter, target, "wool", {
      x: fighter.x + Math.cos(angle) * 56,
      y: fighter.y + Math.sin(angle) * 56,
      angle,
      speed: 950,
      exactSpeed: true,
      damage: 200
    });
  }

  function castLiujin(fighter) {
    if (fighter.shield) {
      return;
    }
    fighter.shield = true;
    addShockwave(fighter.x, fighter.y, fighter.char.color, 110, 3);
    addFloatingText(fighter.x, fighter.y - 74, "姥姥护盾 · 减伤 50", fighter.char.light, 22, 1.2);
  }

  function fireProjectileAt(owner, type, target, options = {}) {
    if (!target) {
      return null;
    }
    const originX = options.originX !== undefined ? options.originX : owner.x;
    const originY = options.originY !== undefined ? options.originY : owner.y;
    const baseAngle = Math.atan2(target.y - originY, target.x - originX);
    const angle = baseAngle + (options.angleOffset || 0);
    const offset = options.offset !== undefined ? options.offset : 52;
    return spawnProjectile({
      owner,
      type,
      x: originX + Math.cos(baseAngle) * offset,
      y: originY + Math.sin(baseAngle) * offset,
      angle,
      target,
      damage: options.damage,
      radius: options.radius,
      speed: options.speed,
      fromActive: options.fromActive !== false,
      skill: options.skill || owner.char.active.name,
      activeId: options.activeId || owner.currentActiveId || owner.char.id,
      canHitOwner: Boolean(options.canHitOwner),
      selfHeal: Boolean(options.selfHeal),
      exactSpeed: Boolean(options.exactSpeed),
      decaySpeed: Boolean(options.decaySpeed),
      decayDamage: Boolean(options.decayDamage),
      splitOnBounce: Boolean(options.splitOnBounce),
      life: options.life,
      onHit: options.onHit || null,
      sourceSoldier: options.sourceSoldier || null
    });
  }

  function spawnProjectile(options) {
    const radii = {
      drain: 16,
      wool: 22,
      part: 18,
      rice: 20,
      fries: 16,
      soldierBullet: 7,
      chougeiBullet: 9,
      urine: 12
    };
    const radius = options.radius || radii[options.type] || 14;
    const legacySpeed = settings.legacyProjectiles;
    const projectileSpeed = options.speed
      ? (legacySpeed || options.exactSpeed ? options.speed : options.speed * 1.56)
      : (legacySpeed ? PROJECTILE_SPEED : PROJECTILE_SPEED * 2.184);
    const projectile = {
      owner: options.owner,
      type: options.type,
      x: options.x,
      y: options.y,
      vx: Math.cos(options.angle) * projectileSpeed,
      vy: Math.sin(options.angle) * projectileSpeed,
      speed: projectileSpeed,
      target: options.target || (options.owner ? enemyOf(options.owner) : null),
      radius,
      damage: options.damage || 0,
      baseDamage: options.decayDamage ? 500 : (options.damage || 0),
      decaySpeed: Boolean(options.decaySpeed),
      decayDamage: Boolean(options.decayDamage),
      splitOnBounce: Boolean(options.splitOnBounce),
      bounces: 0,
      fromActive: options.fromActive !== false,
      skill: options.skill || "投掷",
      activeId: options.activeId || options.owner.currentActiveId || options.owner.char.id,
      canHitOwner: Boolean(options.canHitOwner),
      selfHeal: Boolean(options.selfHeal),
      onHit: options.onHit || null,
      sourceSoldier: options.sourceSoldier || null,
      age: 0,
      life: options.life !== undefined ? options.life : PROJECTILE_LIFETIME,
      rotation: randomBetween(0, TAU),
      spin: randomBetween(-4, 4),
      trail: [],
      dead: false
    };
    game.projectiles.push(projectile);
    return projectile;
  }

  function startChenDash(fighter) {
    fighter.dash = {
      kind: "chen",
      phase: "pause",
      timer: 0.12,
      duration: 0.2,
      step: 0,
      hit: false,
      startX: fighter.x,
      startY: fighter.y,
      endX: fighter.x,
      endY: fighter.y
    };
    fighter.vx = 0;
    fighter.vy = 0;
  }

  function startXiaotouDash(fighter) {
    const target = enemyOf(fighter);
    if (!target) {
      return;
    }

    target.rootTimer = Math.max(target.rootTimer, 0.72);
    addFloatingText(target.x, target.y - 86, "锁定", fighter.char.color, 20, 0.9);
    addShockwave(target.x, target.y, fighter.char.color, 70, 2);

    fighter.dash = {
      kind: "xiaotou",
      phase: "windup",
      timer: 0.32,
      duration: 0.24,
      step: 0,
      hit: false,
      target,
      startX: fighter.x,
      startY: fighter.y,
      endX: target.x,
      endY: target.y
    };
    fighter.vx = 0;
    fighter.vy = 0;
  }

  function triggerLiujinCounter(fighter) {
    const target = enemyOf(fighter);
    if (!target || fighter.hp <= 0) {
      return;
    }

    fighter.shield = false;
    addFloatingText(fighter.x, fighter.y - 82, "护盾破碎", "#ffd7e4", 22, 1.1);
    addShockwave(fighter.x, fighter.y, fighter.char.color, 100, 3);
    addSkillBanner("对吗?!!", fighter.char.color, fighter.player);

    fighter.dash = {
      kind: "liujin",
      phase: "move",
      timer: 0.55,
      duration: 0.55,
      target,
      hit: false,
      startX: fighter.x,
      startY: fighter.y
    };
  }

  function endDash(fighter) {
    if (!fighter.dash) {
      return;
    }
    const target = enemyOf(fighter);
    let angle = randomBetween(0, TAU);
    if (target) {
      angle = Math.atan2(fighter.y - target.y, fighter.x - target.x);
    }
    const speed = 320;
    fighter.vx = Math.cos(angle) * speed;
    fighter.vy = Math.sin(angle) * speed;
    if (Math.abs(fighter.vx) < 80) {
      fighter.vx = fighter.vx >= 0 ? 180 : -180;
    }
    if (Math.abs(fighter.vy) < 80) {
      fighter.vy = fighter.vy >= 0 ? 130 : -130;
    }
    fighter.dash = null;
  }

  function startChenSquat(fighter) {
    if (game.over || fighter.hp <= 0) {
      return;
    }

    fighter.dash = null;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.squat = true;
    fighter.healTimer = 3.5;
    fighter.urineTimer = 3.5;
    fighter.skillCooldown = cooldownFor(fighter, fighter.char.active.cooldown);
    fighter.skillCooldownMax = cooldownFor(fighter, fighter.char.active.cooldown);
    addSkillBanner("开大", fighter.char.color, fighter.player);
    addFloatingText(fighter.x, fighter.y - 76, "开大 · 蹲坑", fighter.char.light, 23, 1.4);
    addShockwave(fighter.x, fighter.y, "#ffb777", 82, 2.5);
  }

  function castSkill(fighter) {
    if (!canCastSkill(fighter)) {
      return false;
    }

    if (fighter.squat) {
      fighter.squat = false;
      fighter.healTimer = 0;
      fighter.urineTimer = 0;
      addFloatingText(fighter.x, fighter.y - 72, "开大结束", "#ffd09a", 18, 0.9);
    }

    const active = activeInfoFor(fighter);
    const skillCharacter = CHARACTER_MAP.get(active.id);
    const skillColor = skillCharacter ? skillCharacter.color : fighter.char.color;
    fighter.currentActiveId = active.id;
    fighter.skillCooldown = cooldownFor(fighter, active.cooldown);
    fighter.skillCooldownMax = cooldownFor(fighter, active.cooldown);
    fighter.castFlash = 1;
    addSkillBanner(active.name, skillColor, fighter.player);
    addShockwave(fighter.x, fighter.y, skillColor, 74, 2);

    switch (active.id) {
      case "jige":
        castJigeSkill(fighter);
        break;
      case "rengzi":
        castRengziSkill(fighter);
        break;
      case "chenjinguo":
        castChenSkill(fighter);
        break;
      case "xiaotou":
        castXiaotouSkill(fighter);
        break;
      case "liujin":
        castLiujinSkill(fighter);
        break;
      case "dingding":
        castDingdingSkill(fighter);
        break;
      case "laojiang":
        castLaojiangSkill(fighter);
        break;
      case "darun":
        castDarunSkill(fighter);
        break;
      case "dagou":
        castDagouSkill(fighter);
        break;
      case "chougei":
        castChougeiSkill(fighter);
        break;
      case "xiaohai":
        castXiaohaiSkill(fighter);
        break;
      case "zc":
        castZcSkill(fighter);
        break;
      case "zhaodiao":
        castZhaodiaoSkill(fighter);
        break;
      case "lutou":
        castLutouSkill(fighter);
        break;
      case "zhubi":
        castZhubiSkill(fighter);
        break;
      case "manba":
        castManbaSkill(fighter);
        break;
      case "liangzi":
        castLiangziSkill(fighter);
        break;
      case "supergun":
        castSupergunSkill(fighter);
        break;
      case "shaoye":
        castShaoyeSkill(fighter);
        break;
      case "jizhang":
        castJizhangSkill(fighter);
        break;
      case "shitou":
        castShitouSkill(fighter);
        break;
      case "chushi":
        castChushiSkill(fighter);
        break;
      case "boss_jiang":
        castBossJiangSkill(fighter);
        break;
      default:
        break;
    }

    if (fighter.copiedCharacterId) {
      addFloatingText(fighter.x, fighter.y - 88, "学舌结束 · 恢复米面", "#fff1a3", 16, 1.0);
      fighter.copiedCharacterId = null;
    }

    return true;
  }

  function castJigeSkill(fighter) {
    const bonus = fighter.drainBuff;
    fighter.drainBuff = 0;
    const damage = 100 + bonus;
    for (let index = 0; index < 2; index += 1) {
      scheduleAction(index * 0.35, () => {
        if (game.over || fighter.hp <= 0) {
          return;
        }
        const target = primaryTargetFor(fighter);
        if (Math.random() < 0.5 || !target) {
          game.drains.push({
            owner: fighter,
            x: clamp(fighter.x + randomBetween(-36, 36), FIELD.left + 18, FIELD.right - 18),
            y: clamp(fighter.y + randomBetween(-30, 30), FIELD.top + 18, FIELD.bottom - 18),
            radius: 26,
            life: 11,
            hitCooldowns: {}
          });
          addFloatingText(fighter.x, fighter.y - 74, "地漏放置", fighter.char.light, 18, 1.0);
        } else {
          fireProjectileAt(fighter, "drain", target, {
            damage,
            radius: 16,
            fromActive: true,
            skill: "地漏"
          });
        }
      });
    }

    if (bonus > 0) {
      addFloatingText(fighter.x, fighter.y - 72, `地漏强化 +${bonus}`, fighter.char.light, 18, 1.1);
    }
  }

  function castRengziSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    fireProjectileAt(fighter, "wool", target, {
      damage: 200,
      radius: 22,
      speed: 950,
      exactSpeed: true,
      fromActive: true,
      skill: "钢丝球"
    });
  }

  function castChenSkill(fighter) {
    startMeleeSkill(fighter, {
      skill: "四风三件套",
      lockDuration: 1,
      dashDuration: MELEE_DASH_DURATION,
      cycles: 3,
      damage: 100,
      fromActive: true,
      selfDamageOnHit: 50,
      onFinish: () => {
        if (fighter.char.id === "chenjinguo") {
          startChenSquat(fighter);
        }
      }
    });
  }

  function castXiaotouSkill(fighter) {
    fighter.dashInvincible = true;
    const enemy = enemyOf(fighter);
    if (enemy) {
      applyLockSeal(enemy, 2.8);
    }
    startMeleeSkill(fighter, {
      skill: "我直接打你",
      lockDuration: 1,
      dashDuration: MELEE_DASH_DURATION,
      cycles: 1,
      damage: () => 250 + fighter.lowHpStacks * 100,
      fromActive: true,
      onFinish: () => {
        if (enemy) {
          enemy.silenceTimer = 0;
        }
      }
    });
  }

  function castLiujinSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    fireProjectileAt(fighter, "part", target, {
      damage: 200,
      radius: 18,
      fromActive: true,
      skill: "胶佬"
    });
  }

  function castDingdingSkill(fighter) {
    startMeleeSkill(fighter, {
      skill: "胃袋冲撞",
      lockDuration: 1,
      dashDuration: MELEE_DASH_DURATION,
      cycles: 1,
      damage: 200,
      fromActive: true,
      onHit: (target) => {
        if (target && target.char && Math.random() < 0.25) {
          applyStun(target, 2, true, fighter, {
            sealActive: false,
            sealPassive: false,
            cancelSkills: false,
            stopVelocity: false
          });
        }
      }
    });
  }

  function castLaojiangSkill(fighter) {
    placeSoldier(fighter);
    scheduleAction(3.5, () => placeSoldier(fighter));
  }

  function castDarunSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    fireProjectileAt(fighter, "rice", target, {
      damage: 200,
      radius: 20,
      offset: 72,
      fromActive: true,
      skill: "米面",
      canHitOwner: true,
      selfHeal: true,
      onHit: (hitTarget) => {
        if (hitTarget && hitTarget.char && hitTarget !== fighter) {
          applyPoison(hitTarget, fighter, 8);
        }
      }
    });
  }

  function castDagouSkill(fighter) {
    let football = findFootball(fighter);
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }

    if (!football) {
      football = {
        kind: "football",
        owner: fighter,
        x: fighter.x,
        y: fighter.y,
        r: 24,
        dirX: 0,
        dirY: 0,
        speed: 0,
        moveTimer: 0,
        hitCooldown: 0,
        ownerHitCooldown: 0,
        activeId: fighter.currentActiveId || "dagou",
        color: "#ffffff"
      };
      game.footballs.push(football);
    } else if (Math.hypot(football.x - fighter.x, football.y - fighter.y) > 90) {
      football.x = clamp(fighter.x + Math.cos(fighter.facing) * 58, FIELD.left + 24, FIELD.right - 24);
      football.y = clamp(fighter.y + Math.sin(fighter.facing) * 58, FIELD.top + 24, FIELD.bottom - 24);
      football.speed = 0;
      football.moveTimer = 0;
      addFloatingText(fighter.x, fighter.y - 72, "足球传回脚下", "#d9c6ff", 17, 1.0);
      addShockwave(fighter.x, fighter.y, fighter.char.color, 58, 2);
    }

    const angle = Math.atan2(target.y - football.y, target.x - football.x);
    football.dirX = Math.cos(angle);
    football.dirY = Math.sin(angle);
    football.speed = FOOTBALL_KICK_SPEED;
    football.moveTimer = FOOTBALL_MOVE_TIME;
    football.hitCooldown = 0;
    football.ownerHitCooldown = 0.25;
    football.activeId = fighter.currentActiveId || "dagou";
    addShockwave(football.x, football.y, "#ffffff", 48, 2);
    addFloatingText(football.x, football.y - 42, "射门！", "#ffffff", 18, 0.9);
  }

  function castChougeiSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    fireProjectileAt(fighter, "chougeiBullet", target, {
      radius: 9,
      fromActive: true,
      skill: "颗秒",
      decayDamage: true
    });
  }

  function castXiaohaiSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    const damage = [75, 50, 25][Math.min(2, fighter.weaponStage - 1)] || 75;
    fireProjectileAt(fighter, "knife", target, {
      damage,
      radius: 14,
      fromActive: true,
      skill: ".d",
      onHit: () => {
        fighter.money += 100;
        addFloatingText(fighter.x, fighter.y - 76, "+100 金钱", "#ffe7a0", 17, 0.9);
        if (fighter.money >= 200 && fighter.weaponStage < 3) {
          fighter.money -= 200;
          fighter.weaponStage += 1;
          const names = ["手枪", "AK", "大狙"];
          addFloatingText(fighter.x, fighter.y - 100, `武器升级：${names[fighter.weaponStage - 1]}`, "#fff1bd", 22, 1.4);
          addShockwave(fighter.x, fighter.y, "#ffd166", 90, 2.5);
        }
      }
    });
  }

  function castZcSkill(fighter) {
    startZcSkill(fighter);
  }

  function castZhaodiaoSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    fireProjectileAt(fighter, "zhaodiao", target, {
      damage: 200,
      radius: 26,
      fromActive: true,
      skill: "赵吊肉丸",
      splitOnBounce: true
    });
  }

  function onZhaodiaoHit(fighter, target) {
    if (!fighter || !target || fighter.char.id !== "zhaodiao" || fighter.teamId === target.teamId) {
      return;
    }
    fighter.zhaodiaoHits += 1;
    if (fighter.zhaodiaoHits === 2) {
      const buff = ["伤害+10%", "移速+8%", "回复100"][Math.floor(Math.random() * 3)];
      if (buff === "伤害+10%") fighter.damageMul *= 1.1;
      if (buff === "移速+8%") fighter.speedMul *= 1.08;
      if (buff === "回复100") fighter.hp = Math.min(fighter.maxHp, fighter.hp + 100);
      addFloatingText(fighter.x + 46, fighter.y - 20, "✋", "#ffe0c0", 30, 3);
      addFloatingText(fighter.x, fighter.y - 96, `打响指：${buff}`, "#ffd1d1", 20, 1.3);
    }
    if (fighter.zhaodiaoHits >= 3) {
      target.redWarmTimer = 10;
      target.skillCooldown += 3;
      addFloatingText(fighter.x, fighter.y - 114, `我看这个${target.char.name}吊就是个乐子！`, "#ff8d8d", 17, 1.6);
      playAngrySound();
      fighter.zhaodiaoHits = 0;
    }
  }

  function playAngrySound() {
    const audioContext = audioState.ctx;
    if (!audioContext) {
      return;
    }
    const now = audioContext.currentTime;
    playTone(now, 150, 0.34, 0.16, "sawtooth", 78);
    playTone(now + 0.03, 96, 0.4, 0.14, "square", 52);
  }

  function splitZhaodiaoProjectile(projectile) {
    const baseAngle = Math.atan2(projectile.vy, projectile.vx);
    for (const spread of [-0.6, 0.6]) {
      spawnProjectile({
        owner: projectile.owner,
        type: "zhaodiaoSmall",
        x: projectile.x + Math.cos(baseAngle) * 16,
        y: projectile.y + Math.sin(baseAngle) * 16,
        angle: baseAngle + spread,
        speed: projectile.speed,
        damage: 100,
        radius: 14,
        life: PROJECTILE_LIFETIME,
        fromActive: true,
        skill: "赵吊肉丸",
        activeId: projectile.activeId || "zhaodiao"
      });
    }
    addFloatingText(projectile.x, projectile.y - 40, "分裂！", "#ffd1d1", 17, 0.9);
    addShockwave(projectile.x, projectile.y, "#f0b29a", 60, 2);
  }

  function castLutouSkill(fighter) {
    startLutouSkill(fighter);
  }

  function castZhubiSkill(fighter) {
    const target = primaryTargetFor(fighter) || enemyOf(fighter);
    if (!target) {
      return;
    }
    fighter.dash = {
      kind: "zhubiStep",
      phase: "lock",
      timer: 0.5,
      target,
      step: 0,
      stepTimer: 0,
      stepStartX: fighter.x,
      stepStartY: fighter.y,
      stepEndX: fighter.x,
      stepEndY: fighter.y,
      stepDxX: 0,
      stepDxY: 0,
      hit: false
    };
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = Math.atan2(target.y - fighter.y, target.x - fighter.x);
    addFloatingText(target.x, target.y - 76, "三步上篮·锁定", fighter.char.color, 17, 0.9);
  }

  function finishZhubiStep(fighter, dash, throwBall) {
    fighter.dash = null;
    fighter.vx = fighter.baseVx;
    fighter.vy = fighter.baseVy;
    if (!throwBall) {
      return;
    }
    const target = (dash && dash.target && dash.target.hp > 0)
      ? dash.target
      : (primaryTargetFor(fighter) || enemyOf(fighter));
    if (!target) {
      return;
    }
    fireProjectileAt(fighter, "basketball", target, {
      damage: 150,
      radius: 18,
      fromActive: true,
      skill: "三步上篮"
    });
    addFloatingText(fighter.x, fighter.y - 80, "🏀 上篮！", "#ffe39a", 18, 1.0);
    addShockwave(fighter.x, fighter.y, fighter.char.color, 70, 2);
  }

  function updateZhubiStep(fighter, delta) {
    const dash = fighter.dash;
    if (!dash) {
      return;
    }
    const target = dash.target;
    if (dash.phase === "lock") {
      fighter.vx = 0;
      fighter.vy = 0;
      if (target && target.hp > 0) {
        fighter.facing = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      }
      dash.timer -= delta;
      if (dash.timer <= 0) {
        dash.phase = "step";
        dash.step = 0;
        dash.stepTimer = 0;
        const aimX = target && target.hp > 0 ? target.x : fighter.x + Math.cos(fighter.facing) * 160;
        const aimY = target && target.hp > 0 ? target.y : fighter.y + Math.sin(fighter.facing) * 160;
        dash.stepDxX = (aimX - fighter.x) / 3;
        dash.stepDxY = (aimY - fighter.y) / 3;
        dash.stepStartX = fighter.x;
        dash.stepStartY = fighter.y;
        dash.stepEndX = fighter.x + dash.stepDxX;
        dash.stepEndY = fighter.y + dash.stepDxY;
        addShockwave(fighter.x, fighter.y, fighter.char.color, 54, 1.8);
      }
      return;
    }
    if (!target || target.hp <= 0) {
      finishZhubiStep(fighter, dash, true);
      return;
    }
    dash.stepTimer += delta;
    const stepDuration = 0.2;
    const progress = clamp(dash.stepTimer / stepDuration, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    fighter.x = lerp(dash.stepStartX, dash.stepEndX, eased);
    fighter.y = lerp(dash.stepStartY, dash.stepEndY, eased);
    fighter.facing = Math.atan2(target.y - fighter.y, target.x - fighter.x);
    if (Math.hypot(fighter.x - target.x, fighter.y - target.y) < fighter.r + target.r + 10) {
      dash.hit = true;
      dealSkillDamage(target, 150, {
        kind: "melee",
        source: fighter,
        skill: "三步上篮",
        fromActive: true,
        activeId: "zhubi",
        deferVictory: true
      });
      const away = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      applyKnockback(target, away, 900, 0.45);
      target.slowTimer = Math.max(target.slowTimer, 4);
      target.slowFactor = Math.min(target.slowFactor, 0.6);
      addFloatingText(target.x, target.y - 84, "肘飞！-150", "#fff3c3", 20, 1.1);
      addShockwave(target.x, target.y, fighter.char.color, 90, 2.2);
      checkVictory();
      fighter.dash = null;
      return;
    }
    if (dash.stepTimer >= stepDuration) {
      dash.step += 1;
      dash.stepTimer = 0;
      if (dash.step >= 3) {
        finishZhubiStep(fighter, dash, true);
        return;
      }
      dash.stepStartX = fighter.x;
      dash.stepStartY = fighter.y;
      dash.stepEndX = fighter.x + dash.stepDxX;
      dash.stepEndY = fighter.y + dash.stepDxY;
    }
  }

  function fanSweepZhubi(fighter) {
    const primary = primaryTargetFor(fighter) || enemyOf(fighter);
    let hitAny = false;
    for (const enemy of enemyTargetsFor(fighter)) {
      const distance = Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y);
      if (distance > 210) {
        continue;
      }
      const toEnemy = Math.atan2(enemy.y - fighter.y, enemy.x - fighter.x);
      let diff = Math.abs(toEnemy - fighter.facing);
      diff = Math.min(diff, TAU - diff);
      if (diff < 1.0 || enemy === primary) {
        dealSkillDamage(enemy, 150, {
          kind: "melee",
          source: fighter,
          skill: "上梁山去",
          fromActive: true,
          activeId: "zhubi",
          deferVictory: true
        });
        addFloatingText(enemy.x, enemy.y - 64, "-150", "#ffffff", 18, 0.8);
        addSparks(enemy.x, enemy.y, fighter.char.color, 8, 150);
        hitAny = true;
      }
    }
    if (!hitAny && primary && Math.hypot(primary.x - fighter.x, primary.y - fighter.y) <= 210) {
      dealSkillDamage(primary, 150, {
        kind: "melee",
        source: fighter,
        skill: "上梁山去",
        fromActive: true,
        activeId: "zhubi",
        deferVictory: true
      });
      addFloatingText(primary.x, primary.y - 64, "-150", "#ffffff", 18, 0.8);
      addSparks(primary.x, primary.y, fighter.char.color, 8, 150);
      hitAny = true;
    }
    addFloatingText(fighter.x, fighter.y - 72, "横扫", fighter.char.light, 18, 1.0);
    addShockwave(fighter.x, fighter.y, fighter.char.color, 130, 2.5);
    checkVictory();
  }

  function castManbaSkill(fighter) {
    fighter.manbaDefense = 6;
    fighter.manbaHitThisDefense = false;
    addFloatingText(fighter.x, fighter.y - 86, "四班钢门！", "#e8ddff", 22, 1.1);
  }

  function castLiangziSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) return;
    fireProjectileAt(fighter, "orb", target, {
      damage: 180,
      radius: 24,
      fromActive: true,
      skill: "给我去玩FGO",
      onHit: (hitTarget) => {
        if (hitTarget && hitTarget.char) {
          hitTarget.slowTimer = Math.max(hitTarget.slowTimer, 2);
          hitTarget.slowFactor = 0.65;
          addFloatingText(hitTarget.x, hitTarget.y - 72, "减速", "#ffb7ed", 17, 0.9);
        }
      }
    });
  }

  function supergunProjectileTypeFor(sourceId) {
    switch (sourceId) {
      case "jige": return "drain";
      case "rengzi": return "wool";
      case "liujin": return "part";
      case "darun": return "rice";
      case "chougei": return "chougeiBullet";
      case "zhaodiao": return "zhaodiaoSmall";
      case "laojiang": return "soldierBullet";
      case "zhubi": return "zhubi";
      case "jizhang": return "meatball";
      case "shitou": return "slipper";
      case "chushi": return "basketball";
      default: return "orb";
    }
  }

  function supergunBulletConfig(fighter) {
    const infuse = fighter.supergunInfuse;
    if (infuse && infuse.kind === "projectile") {
      return { type: infuse.projectileType || "orb", damage: 15, radius: 8, infuse };
    }
    if (infuse && infuse.kind === "melee") {
      return { type: "fist", damage: 15, radius: 8, infuse };
    }
    return { type: "pea", damage: 10, radius: 6, infuse: null };
  }

  function applySupergunInfuseEffect(fighter, hitTarget, infuse) {
    if (!infuse || !hitTarget || !hitTarget.char || hitTarget.hp <= 0) {
      return;
    }
    if (infuse.kind === "melee") {
      if (infuse.sourceId === "dingding" && Math.random() < 0.4) {
        applyStun(hitTarget, 2, false, fighter);
      } else if (infuse.sourceId === "zc") {
        hitTarget.slowTimer = Math.max(hitTarget.slowTimer, 2);
        hitTarget.slowFactor = Math.min(hitTarget.slowFactor, 0.6);
      } else if (infuse.sourceId === "xiaotou") {
        applyLockSeal(hitTarget, 2);
      } else if (infuse.sourceId === "lutou") {
        hitTarget.skillCooldown += 2;
      }
      return;
    }
    if (infuse.kind === "projectile") {
      if (infuse.sourceId === "darun") {
        applyPoison(hitTarget, fighter, 8);
      } else if (infuse.sourceId === "zhaodiao") {
        hitTarget.slowTimer = Math.max(hitTarget.slowTimer, 1);
        hitTarget.slowFactor = Math.min(hitTarget.slowFactor, 0.7);
      }
    }
  }

  function castSupergunSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    const config = supergunBulletConfig(fighter);
    const fire = (current, angleOffset, offset, radius) => {
      fireProjectileAt(fighter, config.type, current, {
        damage: config.damage,
        radius,
        angleOffset,
        offset,
        life: 2.5,
        fromActive: true,
        skill: config.type === "pea" ? "豌豆" : "元素融合",
        onHit: config.infuse
          ? (hitTarget) => applySupergunInfuseEffect(fighter, hitTarget, config.infuse)
          : null
      });
    };
    // 普攻 4 颗沿同一条直线依次发射（融合时替换成对应弹体）
    for (let i = 0; i < 4; i += 1) {
      fire(target, 0, 52 + i * 14, config.radius);
    }
    if (Math.random() < fighter.supergunStack) {
      // 开大：面对对手 20° 扇形，3 秒内依次发射 100 颗，每颗存在 2.5 秒
      const fanHalf = 10 * Math.PI / 180;
      for (let i = 0; i < 100; i += 1) {
        scheduleAction(i * 0.03, () => {
          if (game.over || fighter.hp <= 0) {
            return;
          }
          const current = primaryTargetFor(fighter);
          if (!current) {
            return;
          }
          const angleOffset = ((i / 99) - 0.5) * 2 * fanHalf;
          fire(current, angleOffset, 26, Math.max(5, config.radius - 1));
        });
      }
      fighter.supergunStack = 0.03;
      fighter.supergunInfuse = null;
      addFloatingText(fighter.x, fighter.y - 96, "大哥之力！", "#d4ffda", 24, 1.3);
      addShockwave(fighter.x, fighter.y, fighter.char.color, 120, 3);
    } else {
      fighter.supergunStack = Math.min(0.5, fighter.supergunStack + 0.02);
    }
  }

  function playLaughSound() {
    const ctx = getCountdownBoostContext();
    if (!ctx) {
      return;
    }
    const start = ctx.currentTime + 0.02;
    [520, 470, 520, 470, 430].forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(frequency, start + index * 0.09);
      gain.gain.setValueAtTime(0.0001, start + index * 0.09);
      gain.gain.linearRampToValueAtTime(0.07 * sfxMaster(), start + index * 0.09 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.09 + 0.09);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start + index * 0.09);
      oscillator.stop(start + index * 0.09 + 0.11);
    });
  }

  function startLaugh(target, duration, source) {
    if (!target || !target.char || target.hp <= 0) {
      return;
    }
    target.laughTimer = duration;
    target.laughTotal = duration;
    target.laughTick = 2;
    target.laughSource = source || null;
    target.vx = 0;
    target.vy = 0;
    addFloatingText(target.x, target.y - 84, "哈哈哈哈哈！", "#ffe066", 22, 1.3);
    addShockwave(target.x, target.y, "#ffe066", 72, 2);
    playLaughSound();
  }

  function applyHerniatedDisk(target) {
    if (!target || !target.char || target.hp <= 0) {
      return;
    }
    target.slowTimer = Math.max(target.slowTimer, 6);
    target.slowFactor = Math.min(target.slowFactor, 0.65);
    target.skillCooldown += 1;
  }

  function startKfcField(fighter) {
    if (!fighter || game.over || fighter.hp <= 0 || fighter.kfcTriggered) {
      return;
    }
    fighter.kfcTriggered = true;
    fighter.kfcHits = 0;
    fighter.kfcChickenTimer = 0;
    fighter.kfcOriginalMap = game.map;
    game.map = MAP_MAP.get("kfc") || game.map;
    game.chickens = [];
    if (mapReadout) {
      mapReadout.textContent = "KFC";
    }
    if (battleScreen) {
      battleScreen.style.setProperty("--map-accent", (game.map && game.map.accent) || "#ffef9f");
    }
    addFloatingText(fighter.x, fighter.y - 100, "KFC领域展开！", "#ffe066", 24, 1.4);
    addShockwave(fighter.x, fighter.y, "#ffd166", 150, 3);
  }

  function castShaoyeSkill(fighter) {
    game.lightWaves.push({
      owner: fighter,
      x: fighter.x,
      y: fighter.y,
      radius: 24,
      speed: 55,
      life: 5,
      maxLife: 5,
      hit: new Set()
    });
    fighter.shaoyeShakeTimer = 2;
    fighter.shaoyeShakeX = fighter.x;
    fighter.shaoyeShakeY = fighter.y;
    fighter.vx = 0;
    fighter.vy = 0;
    addFloatingText(fighter.x, fighter.y - 86, "我嗓门不大！", fighter.char.light, 22, 1.2);
    addFloatingText(fighter.x, fighter.y - 64, "嗡嗡嗡…", "#eeddff", 15, 1.0);
    addShockwave(fighter.x, fighter.y, fighter.char.color, 60, 1.6);
  }

  function castJizhangSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    if ((fighter.jizhangCasts || 0) < 6) {
      fighter.jizhangCasts = (fighter.jizhangCasts || 0) + 1;
      fireProjectileAt(fighter, "meatball", target, {
        damage: 200,
        radius: 28,
        fromActive: true,
        skill: "丸子肉",
        activeId: "jizhang"
      });
      addFloatingText(fighter.x, fighter.y - 80, `丸子肉 ${fighter.jizhangCasts}/6`, "#ffd8c2", 16, 0.9);
    } else {
      fireProjectileAt(fighter, "fish", target, {
        damage: 150,
        radius: 24,
        fromActive: true,
        skill: "酸菜鱼",
        activeId: "jizhang",
        onHit: (hitTarget) => {
          if (!hitTarget || !hitTarget.char) {
            return;
          }
          hitTarget.slowTimer = Math.max(hitTarget.slowTimer, 6);
          hitTarget.slowFactor = Math.min(hitTarget.slowFactor, 0.65);
          hitTarget.skillCooldown += 1;
        }
      });
      addFloatingText(fighter.x, fighter.y - 80, "酸菜鱼🐟", "#ffd8c2", 16, 0.9);
    }
    if (!fighter.kfcTriggered && fighter.hp < 300) {
      startKfcField(fighter);
    }
  }

  function castShitouSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    fireProjectileAt(fighter, "slipper", target, {
      damage: 200,
      radius: 18,
      fromActive: true,
      skill: "大臭鞋",
      activeId: "shitou",
      onHit: (hitTarget) => {
        if (!hitTarget || !hitTarget.char) {
          return;
        }
        hitTarget.slowTimer = Math.max(hitTarget.slowTimer, 5);
        hitTarget.slowFactor = Math.min(hitTarget.slowFactor, 0.65);
        applyPoison(hitTarget, fighter, 5);
      }
    });
    addFloatingText(fighter.x, fighter.y - 80, "大臭鞋🩴", fighter.char.light, 16, 0.9);
  }

  function castChushiSkill(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return;
    }
    const bonus = fighter.chushiBonus || 0;
    fighter.chushiBonus = 0;
    let shot = null;
    shot = fireProjectileAt(fighter, "basketball", target, {
      damage: 200 + bonus,
      radius: 28,
      fromActive: true,
      skill: "篮球",
      activeId: "chushi",
      decaySpeed: true,
      onHit: (hitTarget) => {
        if (!hitTarget || !hitTarget.char) {
          return;
        }
        const speed = shot ? Math.hypot(shot.vx, shot.vy) : 0;
        const chance = clamp(speed / 950, 0.12, 0.85);
        if (Math.random() < chance) {
          applyHerniatedDisk(hitTarget);
          addFloatingText(hitTarget.x, hitTarget.y - 78, "腰间盘突出！", "#ffd166", 18, 1.1);
        }
      }
    });
    if (Math.random() < 0.4) {
      applyHerniatedDisk(fighter);
      addFloatingText(fighter.x, fighter.y - 90, "腰间盘突出！", "#ffd166", 18, 1.1);
    }
  }

  function castBossJiangSkill(fighter) {
    bossCastPhaseSkill();
  }

  function applyBurn(target, seconds) {
    if (!target || !target.char || target.hp <= 0) {
      return;
    }
    target.burnTimer = Math.max(target.burnTimer || 0, seconds);
    target.burnTick = 2;
    addFloatingText(target.x, target.y - 70, "灼烧 8秒", "#ff9c5a", 18, 1.0);
  }

  function initBossState(fighter, count, maxHp) {
    game.boss = {
      fighter,
      playerCount: count,
      maxHp,
      phase: 1,
      inArena: false,
      arenaTimer: 0,
      midSkillDone: false,
      hpAtEnter: maxHp,
      castCount: 0,
      castTimer: 3,
      units: [],
      warship: null,
      hazards: [],
      supplyTimer: 30,
      phase3Summons: 0,
      straitX: FIELD.right - 300,
      defeated: false,
      defeatTimer: 0,
      victoryPlayed: false
    };
  }

  function bossStraitGeometry() {
    const width = FIELD.right - FIELD.left;
    const height = FIELD.bottom - FIELD.top;
    const x1 = FIELD.right - 8;
    const y1 = FIELD.top + height * 0.43;
    const x2 = FIELD.left + width * 0.53;
    const y2 = FIELD.bottom - 8;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    return {
      x1,
      y1,
      x2,
      y2,
      dx,
      dy,
      len,
      nx: -dy / len,
      ny: dx / len,
      half: 40
    };
  }

  function bossStraitSigned(x, y) {
    const strait = bossStraitGeometry();
    return strait.nx * (x - strait.x1) + strait.ny * (y - strait.y1);
  }

  function bossStraitPoint(t, offset = 0) {
    const strait = bossStraitGeometry();
    return {
      x: strait.x1 + strait.dx * t + strait.nx * offset,
      y: strait.y1 + strait.dy * t + strait.ny * offset
    };
  }

  function bossPhaseCastTarget(phase) {
    return phase === 1 ? 3 : phase === 2 ? 4 : 3;
  }

  function nearestRedFighter(x, y) {
    return teamFighters("red")
      .filter((f) => f.hp > 0)
      .sort((a, b) => (
        (Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
      ))[0] || null;
  }

  function spawnBossUnit(kind) {
    const boss = game.boss;
    const bossX = boss.fighter.x;
    const bossY = boss.fighter.y;
    const spawn = bossStraitPoint(randomBetween(0.25, 0.75), 90);
    const base = {
      owner: boss.fighter,
      x: clamp(spawn.x, FIELD.left + 40, FIELD.right - 40),
      y: clamp(spawn.y, FIELD.top + 40, FIELD.bottom - 40),
      dead: false
    };
    let unit;
    if (kind === "soldier") {
      unit = { ...base, kind: "soldier", r: 20, hp: 100, maxHp: 100, speed: 70, fireTimer: 3, fireInterval: 8, damage: 50, volleys: 1 };
    } else if (kind === "machinegun") {
      unit = { ...base, kind: "machinegun", r: 22, hp: 100, maxHp: 100, speed: 55, fireTimer: 4, fireInterval: 12, damage: 75, volleys: 4 };
    } else {
      unit = { ...base, kind: "tank", r: 30, hp: 300, maxHp: 300, speed: 26, fireTimer: 5, fireInterval: 18, damage: 150, volleys: 1 };
    }
    boss.units.push(unit);
    addFloatingText(unit.x, unit.y - 30, kind === "soldier" ? "士兵" : kind === "machinegun" ? "机枪兵" : "坦克", "#ffe3a1", 16, 1.0);
  }

  function spawnBossWarship() {
    const boss = game.boss;
    const shipPoint = bossStraitPoint(0.5, 0);
    boss.warship = {
      owner: boss.fighter,
      x: shipPoint.x,
      y: shipPoint.y,
      r: 40,
      hp: 500,
      maxHp: 500,
      fireTimer: 5,
      fireInterval: 12,
      dead: false
    };
    addFloatingText(shipPoint.x, shipPoint.y - 60, "战舰登场！", "#9ce7ff", 20, 1.3);
  }

  function bossCastPhaseSkill() {
    const boss = game.boss;
    if (!boss || boss.defeated) {
      return;
    }
    const soldierCount = Math.max(1, boss.playerCount || 1);
    if (boss.phase === 1) {
      for (let index = 0; index < soldierCount; index += 1) {
        spawnBossUnit("soldier");
      }
    } else if (boss.phase === 2) {
      const roll = Math.random();
      const kind = roll < 0.4 ? "soldier" : roll < 0.75 ? "machinegun" : "tank";
      for (let index = 0; index < soldierCount; index += 1) {
        spawnBossUnit(kind);
      }
    } else {
      if (!boss.warship) {
        spawnBossWarship();
      }
      const roll = Math.random();
      const kind = roll < 0.4 ? "soldier" : roll < 0.7 ? "machinegun" : "tank";
      for (let index = 0; index < soldierCount; index += 1) {
        spawnBossUnit(kind);
      }
      boss.phase3Summons += 1;
    }
    boss.castCount += 1;
    addFloatingText(boss.fighter.x, boss.fighter.y - 96, boss.phase >= 3 ? "优势在我！" : "出兵", "#ffe3a1", 22, 1.3);
  }

  function bossEnterArena() {
    const boss = game.boss;
    if (!boss || boss.defeated) {
      return;
    }
    boss.inArena = true;
    boss.arenaTimer = 30;
    boss.midSkillDone = false;
    boss.hpAtEnter = boss.fighter.hp;
    const arena = bossStraitPoint(0.5, 150);
    boss.fighter.x = clamp(arena.x, FIELD.left + 100, FIELD.right - 100);
    boss.fighter.y = clamp(arena.y, FIELD.top + 100, FIELD.bottom - 100);
    addFloatingText(boss.fighter.x, boss.fighter.y - 100, "蒋王博士进入场地！", "#ffe3a1", 24, 1.5);
    addShockwave(boss.fighter.x, boss.fighter.y, "#ffcf66", 160, 3);
  }

  function bossReturnBehind() {
    const boss = game.boss;
    boss.inArena = false;
    boss.arenaTimer = 0;
    boss.midSkillDone = false;
    boss.fighter.x = FIELD.right - 110;
    boss.fighter.y = FIELD.bottom - 110;
    addFloatingText(boss.fighter.x, boss.fighter.y - 90, "退回海峡后", "#ffe3a1", 18, 1.0);
  }

  function castBossWaterColumn() {
    const boss = game.boss;
    boss.hazards.push({
      kind: "water",
      x: randomBetween(FIELD.left + 90, FIELD.left + (FIELD.right - FIELD.left) * 0.52),
      width: 90,
      timer: 2.4,
      entry: 0,
      entryDuration: 0.9,
      hit: new Set()
    });
    addFloatingText(WORLD.width / 2, FIELD.top + 40, "花园口决堤！", "#9ce7ff", 22, 1.4);
  }

  function castBossFireBottle() {
    const boss = game.boss;
    const target = teamFighters("red").filter((f) => f.hp > 0)[Math.floor(Math.random() * Math.max(1, teamFighters("red").filter((f) => f.hp > 0).length))] || nearestRedFighter(boss.fighter.x, boss.fighter.y);
    if (!target) {
      return;
    }
    fireProjectileAt(boss.fighter, "drain", target, {
      damage: 0,
      radius: 14,
      fromActive: true,
      skill: "火烧长沙城",
      onHit: (hitTarget) => {
        boss.hazards.push({
          kind: "fire",
          x: hitTarget ? hitTarget.x : target.x,
          y: hitTarget ? hitTarget.y : target.y,
          radius: 150,
          timer: 6,
          hit: new Set()
        });
        addFloatingText(target.x, target.y - 80, "火烧长沙城！", "#ff9c5a", 20, 1.3);
      }
    });
  }

  function updateBossUnits(delta) {
    const boss = game.boss;
    if (!boss) {
      return;
    }
    for (const unit of boss.units) {
      if (unit.dead || unit.hp <= 0) {
        continue;
      }
      const target = nearestRedFighter(unit.x, unit.y);
      if (target) {
        const dist = Math.hypot(target.x - unit.x, target.y - unit.y);
        if (dist > 230) {
          unit.x += ((target.x - unit.x) / dist) * unit.speed * delta;
          unit.y += ((target.y - unit.y) / dist) * unit.speed * delta;
        }
        unit.x = clamp(unit.x, FIELD.left + unit.r, FIELD.right - unit.r);
        unit.y = clamp(unit.y, FIELD.top + unit.r, FIELD.bottom - unit.r);
        const strait = bossStraitGeometry();
        const signed = strait.nx * (unit.x - strait.x1) + strait.ny * (unit.y - strait.y1);
        const minSigned = strait.half + unit.r + 12;
        if (signed < minSigned) {
          const push = minSigned - signed;
          unit.x = clamp(unit.x + strait.nx * push, FIELD.left + unit.r, FIELD.right - unit.r);
          unit.y = clamp(unit.y + strait.ny * push, FIELD.top + unit.r, FIELD.bottom - unit.r);
        }
        unit.fireTimer -= delta;
        if (unit.fireTimer <= 0) {
          unit.fireTimer = unit.fireInterval;
          for (let i = 0; i < unit.volleys; i += 1) {
            const angleOffset = unit.volleys > 1 ? (i - (unit.volleys - 1) / 2) * 0.12 : 0;
            fireProjectileAt(unit.owner, "soldierBullet", target, {
              originX: unit.x,
              originY: unit.y,
              damage: unit.damage,
              radius: unit.kind === "tank" ? 10 : 6,
              angleOffset,
              offset: unit.r + 8,
              fromActive: true,
              skill: "首领火力"
            });
          }
        }
      }
    }
    if (boss.warship && !boss.warship.dead && boss.warship.hp > 0) {
      const target = nearestRedFighter(boss.warship.x, boss.warship.y);
      boss.warship.fireTimer -= delta;
      if (target && boss.warship.fireTimer <= 0) {
        boss.warship.fireTimer = boss.warship.fireInterval;
        fireProjectileAt(boss.warship.owner, "soldierBullet", target, {
          originX: boss.warship.x,
          originY: boss.warship.y,
          damage: 200,
          radius: 10,
          offset: 46,
          fromActive: true,
          skill: "战舰炮击"
        });
      }
    }
    boss.units = boss.units.filter((u) => !u.dead && u.hp > 0);
  }

  function updateBossHazards(delta) {
    const boss = game.boss;
    if (!boss) {
      return;
    }
    for (const hazard of boss.hazards) {
      hazard.timer -= delta;
      if (hazard.kind === "water") {
        if (hazard.entry === undefined) {
          hazard.entry = 1;
        }
        hazard.entry = Math.min(1, hazard.entry + delta / (hazard.entryDuration || 0.9));
        if (hazard.entry < 1) {
          continue;
        }
        for (const fighter of teamFighters("red")) {
          if (fighter.hp <= 0 || hazard.hit.has(fighter)) {
            continue;
          }
          if (Math.abs(fighter.x - hazard.x) < hazard.width / 2 + fighter.r) {
            hazard.hit.add(fighter);
            dealSkillDamage(fighter, 200, { kind: "hazard", source: boss.fighter, skill: "花园口决堤", fromActive: false, deferVictory: true });
            fighter.slowTimer = Math.max(fighter.slowTimer, 8);
            fighter.slowFactor = Math.min(fighter.slowFactor, 0.6);
            addFloatingText(fighter.x, fighter.y - 70, "决堤减速", "#9ce7ff", 17, 1.0);
          }
        }
      } else if (hazard.kind === "fire") {
        for (const fighter of teamFighters("red")) {
          if (fighter.hp <= 0) {
            continue;
          }
          if (Math.hypot(fighter.x - hazard.x, fighter.y - hazard.y) < hazard.radius + fighter.r) {
            if (!hazard.hit.has(fighter)) {
              hazard.hit.add(fighter);
              dealSkillDamage(fighter, 200, { kind: "hazard", source: boss.fighter, skill: "火烧长沙城", fromActive: false, deferVictory: true });
            }
            if (!fighter.burnTimer) {
              applyBurn(fighter, 8);
            }
          }
        }
      }
    }
    boss.hazards = boss.hazards.filter((h) => h.timer > 0);
  }

  function startBossVictoryCutscene() {
    const boss = game.boss;
    if (!boss || !boss.fighter) {
      return;
    }
    game.resultTimer = 9999;
    const fighter = boss.fighter;
    boss.defeated = true;
    fighter.hp = Math.max(1, fighter.hp);
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.dash = null;
    const retreat = bossStraitPoint(0.5, -150);
    const retreatX = clamp(retreat.x, FIELD.left + 60, FIELD.right - 60);
    const retreatY = clamp(retreat.y, FIELD.top + 60, FIELD.bottom - 60);
    game.bossVictory = {
      active: true,
      stage: "retreat",
      timer: 0,
      elapsed: 0,
      startX: fighter.x,
      startY: fighter.y,
      retreatX,
      retreatY,
      exitStartX: retreatX,
      exitStartY: retreatY,
      flagX: FIELD.right + 90,
      flagY: retreatY,
      music: null,
      musicDone: false
    };
    boss.units = [];
    boss.warship = null;
    boss.hazards = [];
    game.projectiles = [];
    game.drains = [];
    game.straits = [];
    game.airdrops = [];
    game.smokePools = [];
    game.chickens = [];
    game.dogs = [];
    game.lightWaves = [];
    addFloatingText(fighter.x, fighter.y - 110, "蒋王博士退回海峡对岸……", "#ffe3a1", 20, 1.5);
    addShockwave(fighter.x, fighter.y, "#ffcf66", 140, 2.5);
    if (bossHud) {
      bossHud.hidden = true;
    }
    stopMusic(true);
    const victoryAudio = playOneShot(BOSS_VICTORY_AUDIO, 1);
    game.bossVictory.music = victoryAudio;
    if (victoryAudio) {
      victoryAudio.addEventListener("ended", () => {
        if (game.bossVictory) {
          game.bossVictory.musicDone = true;
        }
      });
      victoryAudio.addEventListener("error", () => {
        if (game.bossVictory) {
          game.bossVictory.musicDone = true;
        }
      });
    }
  }

  function updateBossVictoryCutscene(delta) {
    const cut = game.bossVictory;
    if (!cut || !cut.active) {
      return;
    }
    const boss = game.boss;
    const fighter = boss ? boss.fighter : null;
    cut.elapsed += delta;
    cut.timer += delta;
    if (cut.stage === "retreat" && fighter) {
      const progress = clamp(cut.timer / 1.3, 0, 1);
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      fighter.x = lerp(cut.startX, cut.retreatX, eased);
      fighter.y = lerp(cut.startY, cut.retreatY, eased);
      fighter.facing = 0;
      if (progress >= 1) {
        cut.stage = "exit";
        cut.timer = 0;
        cut.exitStartX = fighter.x;
        cut.exitStartY = fighter.y;
      }
    } else if (cut.stage === "exit" && fighter) {
      const progress = clamp(cut.timer / 1.6, 0, 1);
      fighter.x = lerp(cut.exitStartX, FIELD.right + 240, progress * progress);
      fighter.y = cut.exitStartY;
      fighter.facing = 0;
      if (progress >= 1) {
        cut.stage = "flag";
        cut.timer = 0;
      }
    } else if (cut.stage === "flag") {
      const progress = clamp(cut.timer / 2.0, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      cut.flagX = lerp(FIELD.right + 90, FIELD.right - 200, eased);
      cut.flagY = cut.retreatY;
      if (progress >= 1) {
        cut.stage = "hold";
        cut.timer = 0;
      }
    } else if (cut.stage === "hold") {
      cut.flagX = FIELD.right - 200;
      if (cut.timer >= 1.2 && (cut.musicDone || cut.elapsed >= 15)) {
        finishBossVictoryCutscene();
        return;
      }
    }
    if (cut.active && cut.elapsed >= 20) {
      finishBossVictoryCutscene();
    }
  }

  function finishBossVictoryCutscene() {
    const cut = game.bossVictory;
    if (!cut || !cut.active) {
      return;
    }
    cut.active = false;
    cut.stage = "done";
    if (cut.music) {
      try {
        cut.music.pause();
      } catch (error) {
        // ignore audio errors
      }
    }
    game.resultTimer = 0;
  }

  function drawBossVictoryFlag() {
    const cut = game.bossVictory;
    if (!cut || !cut.active || cut.stage === "retreat" || cut.stage === "exit") {
      return;
    }
    const x = cut.flagX;
    const y = cut.flagY;
    const wave = Math.sin(game.elapsed * 4) * 5;
    ctx.save();
    ctx.strokeStyle = "#f2f2f2";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + 46);
    ctx.lineTo(x, y - 72);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 72);
    ctx.quadraticCurveTo(x + 32, y - 80 + wave, x + 68, y - 64);
    ctx.lineTo(x + 68, y - 32);
    ctx.quadraticCurveTo(x + 32, y - 44 + wave, x, y - 36);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "rgba(20, 40, 60, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("投降", x + 34, y + 58);
    ctx.restore();
  }

  function updateBoss(delta) {
    const boss = game.boss;
    if (!boss || game.over) {
      return;
    }
    const fighter = boss.fighter;
    // 常态停止：每帧把首领钉在指定锚点，避免被普通移动/弹墙带跑
    if (boss.inArena) {
      const arena = bossStraitPoint(0.5, 150);
      fighter.x = clamp(arena.x, FIELD.left + 100, FIELD.right - 100);
      fighter.y = clamp(arena.y, FIELD.top + 100, FIELD.bottom - 100);
    } else {
      fighter.x = FIELD.right - 110;
      fighter.y = FIELD.bottom - 110;
    }
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.baseVx = 0;
    fighter.baseVy = 0;
    if (fighter.hp <= 0) {
      if (!boss.defeated) {
        boss.defeated = true;
        boss.defeatTimer = 2;
        boss.fighter.x = clamp(boss.fighter.x + 120, FIELD.left + 60, FIELD.right - 60);
        addFloatingText(boss.fighter.x, boss.fighter.y - 100, "蒋王博士溃逃 · 白旗！", "#ffffff", 22, 1.5);
      } else {
        boss.defeatTimer -= delta;
        if (boss.defeatTimer <= 0 && !boss.victoryPlayed) {
          boss.victoryPlayed = true;
          playBattleEndCue();
        }
      }
      return;
    }

    // 阶段推进
    const ratio = fighter.hp / boss.maxHp;
    const phase = ratio > 2 / 3 ? 1 : ratio > 1 / 3 ? 2 : 3;
    if (phase > boss.phase) {
      boss.phase = phase;
      boss.castCount = 0;
      boss.castTimer = 2;
      boss.phase3Summons = 0;
      boss.warship = null;
      addSkillBanner(`蒋王博士 · 第${phase}阶段`, fighter.color, fighter.player);
      addFloatingText(fighter.x, fighter.y - 110, `阶段 ${phase}`, "#ffe3a1", 26, 1.6);
    }

    if (!boss.inArena) {
      // 在海峡后：周期出兵
      boss.castTimer -= delta;
      if (boss.castTimer <= 0) {
        boss.castTimer = boss.phase === 2 ? 10 : 8;
        bossCastPhaseSkill();
        const shouldEnter = boss.phase === 3
          ? (boss.warship && boss.warship.hp <= 0 && boss.phase3Summons >= 3)
          : boss.castCount >= bossPhaseCastTarget(boss.phase);
        if (shouldEnter) {
          bossEnterArena();
        }
      }
    } else {
      // 在场地中停留 30 秒
      boss.arenaTimer -= delta;
      if (!boss.midSkillDone && boss.arenaTimer <= 15) {
        boss.midSkillDone = true;
        if (Math.random() < 0.5) {
          castBossWaterColumn();
        } else {
          castBossFireBottle();
        }
      }
      if (boss.arenaTimer <= 0) {
        const lostThird = boss.fighter.hp <= boss.hpAtEnter * 2 / 3;
        bossReturnBehind();
        if (lostThird) {
          boss.phase = Math.min(3, boss.phase + 1);
          boss.castCount = 0;
          boss.castTimer = 2;
          boss.phase3Summons = 0;
          boss.warship = null;
        } else {
          boss.castCount = 0;
          boss.castTimer = 2;
        }
      }
    }

    // 补给空投：每 30 秒在玩家附近
    boss.supplyTimer -= delta;
    if (boss.supplyTimer <= 0) {
      boss.supplyTimer = 30;
      const anchor = nearestRedFighter(WORLD.width / 2, WORLD.height / 2);
      if (anchor) {
        game.airdrops.push({
          x: clamp(anchor.x + randomBetween(-160, 160), FIELD.left + 30, FIELD.right - 30),
          y: clamp(anchor.y + randomBetween(-120, 120), FIELD.top + 30, FIELD.bottom - 30),
          timer: 8
        });
      }
    }

    updateBossUnits(delta);
    updateBossHazards(delta);
  }

  function drawBossOverlay() {
    const boss = game.boss;
    if (!boss || !boss.fighter) {
      return;
    }
    const barW = 260;
    const barH = 26;
    const x = 18;
    const y = 18;
    const ratio = clamp(boss.fighter.hp / boss.maxHp, 0, 1);
    ctx.save();
    roundRectPath(ctx, x - 4, y - 4, barW + 8, barH + 8, 12);
    ctx.fillStyle = "rgba(5, 10, 18, 0.9)";
    ctx.fill();
    roundRectPath(ctx, x, y, barW, barH, 8);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    // 血管式填充
    const fill = barW * ratio;
    if (fill > 0.5) {
      const grad = ctx.createLinearGradient(x, 0, x + barW, 0);
      grad.addColorStop(0, "#ff5c5c");
      grad.addColorStop(1, "#d22b2b");
      roundRectPath(ctx, x, y, fill, barH, 8);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    // 三分之一分隔线
    ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
    ctx.lineWidth = 2;
    for (let seg = 1; seg < 3; seg += 1) {
      const sx = x + barW * seg / 3;
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx, y + barH);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, x, y, barW, barH, 8);
    ctx.stroke();
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe4a3";
    ctx.fillText(`蒋王博士 · ${Math.ceil(boss.fighter.hp)} / ${boss.maxHp}`, x + 10, y + barH / 2 + 0.5);
    ctx.restore();
  }

  function drawBossWorld() {
    const boss = game.boss;
    if (!boss || !boss.fighter) {
      return;
    }
    // 海峡（沿红线方向斜向贯穿）
    const strait = bossStraitGeometry();
    const straitAngle = Math.atan2(strait.dy, strait.dx);
    const grad = ctx.createLinearGradient(0, -strait.half, 0, strait.half);
    grad.addColorStop(0, "rgba(76, 207, 255, 0.05)");
    grad.addColorStop(0.5, "rgba(76, 207, 255, 0.26)");
    grad.addColorStop(1, "rgba(18, 113, 176, 0.38)");
    ctx.save();
    ctx.translate(strait.x1, strait.y1);
    ctx.rotate(straitAngle);
    const straitExtend = 220;
    ctx.fillStyle = grad;
    ctx.fillRect(-straitExtend, -strait.half, strait.len + straitExtend * 2, strait.half * 2);
    ctx.strokeStyle = "rgba(164, 239, 255, 0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-straitExtend, -strait.half);
    ctx.lineTo(strait.len + straitExtend, -strait.half);
    ctx.moveTo(-straitExtend, strait.half);
    ctx.lineTo(strait.len + straitExtend, strait.half);
    ctx.stroke();
    for (let lineIndex = 1; lineIndex <= 3; lineIndex += 1) {
      const lineY = -strait.half + (strait.half * 2) * (lineIndex / 4);
      ctx.beginPath();
      for (let x = -straitExtend; x <= strait.len + straitExtend; x += 18) {
        const y = lineY + Math.sin(x * 0.035 + game.elapsed * 1.4 + lineIndex) * 5;
        if (x === -straitExtend) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = "rgba(164, 239, 255, 0.22)";
      ctx.stroke();
    }
    ctx.restore();
    const straitMid = bossStraitPoint(0.5, 0);
    ctx.save();
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(164, 239, 255, 0.62)";
    ctx.fillText("抬腕海峡", straitMid.x, straitMid.y);
    ctx.restore();

    // 单位
    for (const unit of boss.units) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(unit.x, unit.y + unit.r * 0.9, unit.r * 0.9, unit.r * 0.3, 0, 0, TAU);
      ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(unit.x, unit.y, unit.r, 0, TAU);
      ctx.fillStyle = unit.kind === "tank" ? "#8a6b2f" : "#7fb6e0";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = `${unit.kind === "tank" ? 18 : 15}px "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(unit.kind === "tank" ? "🛡️" : "🥶", unit.x, unit.y);
      ctx.restore();
    }

    // 战舰
    if (boss.warship && boss.warship.hp > 0) {
      const ship = boss.warship;
      ctx.save();
      ctx.font = '34px "Segoe UI Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🚢", ship.x, ship.y);
      const hpRatio = clamp(ship.hp / ship.maxHp, 0, 1);
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(ship.x - 30, ship.y + 26, 60, 5);
      ctx.fillStyle = "#ff8d8d";
      ctx.fillRect(ship.x - 30, ship.y + 26, 60 * hpRatio, 5);
      ctx.restore();
    }

    // 危害
    for (const hazard of boss.hazards) {
      ctx.save();
      if (hazard.kind === "water") {
        const progress = clamp(hazard.entry === undefined ? 1 : hazard.entry, 0, 1);
        const waterBottom = FIELD.top + (FIELD.bottom - FIELD.top) * progress;
        ctx.fillStyle = "rgba(80, 190, 255, 0.4)";
        ctx.fillRect(hazard.x - hazard.width / 2, FIELD.top, hazard.width, waterBottom - FIELD.top);
        ctx.strokeStyle = "rgba(190, 235, 255, 0.6)";
        ctx.lineWidth = 2;
        ctx.strokeRect(hazard.x - hazard.width / 2, FIELD.top, hazard.width, waterBottom - FIELD.top);
        if (progress < 1) {
          ctx.beginPath();
          for (let px = hazard.x - hazard.width / 2; px <= hazard.x + hazard.width / 2; px += 8) {
            const waveY = waterBottom + Math.sin(px * 0.09 + game.elapsed * 9) * 6;
            if (px === hazard.x - hazard.width / 2) {
              ctx.moveTo(px, waveY);
            } else {
              ctx.lineTo(px, waveY);
            }
          }
          ctx.strokeStyle = "rgba(210, 245, 255, 0.9)";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(hazard.x, hazard.y, hazard.radius, 0, TAU);
        ctx.fillStyle = "rgba(255, 120, 40, 0.3)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 180, 90, 0.7)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 白旗（胜利过场中改由独立白旗入场）
    if (boss.defeated && !(game.bossVictory && game.bossVictory.active)) {
      ctx.save();
      ctx.strokeStyle = "#e8e8e8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(boss.fighter.x, boss.fighter.y - 90);
      ctx.lineTo(boss.fighter.x, boss.fighter.y - 140);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(boss.fighter.x, boss.fighter.y - 140, 34, 24);
      ctx.restore();
    }
  }

  function bossUnitHitTest(x, y, radius, damage) {
    const boss = game.boss;
    if (!boss) {
      return false;
    }
    for (const unit of boss.units) {
      if (unit.dead || unit.hp <= 0) {
        continue;
      }
      if (Math.hypot(x - unit.x, y - unit.y) < radius + unit.r) {
        unit.hp -= damage;
        addSparks(unit.x, unit.y, "#ffffff", 5, 110);
        if (unit.hp <= 0) {
          unit.dead = true;
          addFloatingText(unit.x, unit.y - 30, "击破", "#ffe3a1", 16, 0.9);
        }
        return true;
      }
    }
    const ship = boss.warship;
    if (ship && !ship.dead && ship.hp > 0 && Math.hypot(x - ship.x, y - ship.y) < radius + ship.r) {
      ship.hp -= damage;
      addSparks(ship.x, ship.y, "#ff8d8d", 6, 130);
      if (ship.hp <= 0) {
        ship.dead = true;
        addFloatingText(ship.x, ship.y - 40, "战舰击沉！", "#ff8d8d", 20, 1.4);
        addShockwave(ship.x, ship.y, "#ff8d8d", 120, 3);
      }
      return true;
    }
    return false;
  }

  function castFries(fighter) {
    const target = primaryTargetFor(fighter);
    if (!target) {
      return false;
    }
    fireProjectileAt(fighter, "fries", target, {
      damage: 150,
      radius: 16,
      fromActive: false,
      skill: "番茄酱薯条",
      onHit: (hitTarget) => {
        if (!hitTarget || !hitTarget.char) {
          return;
        }
        if (hitTarget.char.id === "liujin") {
          addFloatingText(hitTarget.x, hitTarget.y - 82, "是nm啥比吗", "#ffe08b", 18, 1.25);
        }
        if (hitTarget.char.id === "darun") {
          addFloatingText(fighter.x, fighter.y - 82, "我幼儿园就开始吃烫饭了！", "#ffe08b", 17, 1.35);
        }
      }
    });
    addFloatingText(fighter.x, fighter.y - 70, "🍟 番茄酱薯条", "#ffe39a", 18, 1.0);
    return true;
  }

  function applyKnockback(fighter, angle, speed = 900, duration = 0.45) {
    if (!fighter || fighter.hp <= 0) {
      return;
    }
    fighter.knockbackTimer = duration;
    fighter.knockbackVx = Math.cos(angle) * speed;
    fighter.knockbackVy = Math.sin(angle) * speed;
    fighter.dash = null;
  }

  function startZcSkill(fighter) {
    if (game.over || fighter.hp <= 0) {
      return false;
    }
    const target = primaryTargetFor(fighter) || enemyOf(fighter);
    if (!target) {
      return false;
    }
    fighter.dash = {
      kind: "zc",
      phase: "lock",
      target,
      timer: 1,
      dashTimer: 0.8,
      hit: false,
      shoves: 0,
      shoveTimer: 0,
      shoveDir: 1,
      baseAngle: Math.atan2(target.y - fighter.y, target.x - fighter.x)
    };
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = fighter.dash.baseAngle;
    addFloatingText(target.x, target.y - 76, "锁定", fighter.char.color, 17, 0.85);
    return true;
  }

  function startZcSpin(fighter) {
    if (game.over || fighter.hp <= 0) {
      return false;
    }
    const target = primaryTargetFor(fighter) || enemyOf(fighter);
    if (!target) {
      return false;
    }
    fighter.dash = {
      kind: "zcspin",
      phase: "lock",
      target,
      timer: 1,
      dashTimer: 0.8,
      hit: false,
      spinProgress: 0,
      spinDuration: 1.5,
      spinAngleBase: 0,
      spinRadius: fighter.r + target.r + 8,
      baseAngle: Math.atan2(target.y - fighter.y, target.x - fighter.x)
    };
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = fighter.dash.baseAngle;
    addFloatingText(target.x, target.y - 76, "锁定", fighter.char.color, 17, 0.85);
    return true;
  }

  function updateZcSkill(fighter, delta) {
    const dash = fighter.dash;
    if (!dash) {
      return;
    }
    const target = dash.target;
    if (!target || target.hp <= 0) {
      endDash(fighter);
      return;
    }

    if (dash.phase === "lock") {
      dash.baseAngle = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      fighter.facing = dash.baseAngle;
      fighter.vx = 0;
      fighter.vy = 0;
      dash.timer -= delta;
      if (dash.timer <= 0) {
        dash.phase = "dash";
        addShockwave(fighter.x, fighter.y, fighter.char.color, 58, 2);
      }
      return;
    }

    if (dash.phase === "dash") {
      const slow = fighterStraitSlowFactor(fighter);
      fighter.x += Math.cos(dash.baseAngle) * MELEE_DASH_SPEED * delta * slow;
      fighter.y += Math.sin(dash.baseAngle) * MELEE_DASH_SPEED * delta * slow;
      fighter.facing = dash.baseAngle;
      dash.dashTimer -= delta;
      const distance = Math.hypot(target.x - fighter.x, target.y - fighter.y);
      if (distance < fighter.r + target.r + 8) {
        dash.phase = "shove";
        dash.shoves = 3;
        dash.shoveTimer = 0;
        dash.shoveDir = 1;
        fighter.vx = 0;
        fighter.vy = 0;
        target.vx = 0;
        target.vy = 0;
        addFloatingText(target.x, target.y - 84, "绿色性侵", fighter.char.light, 20, 1.0);
      } else if (dash.dashTimer <= 0) {
        endDash(fighter);
      }
      return;
    }

    fighter.vx = 0;
    fighter.vy = 0;
    target.vx = 0;
    target.vy = 0;
    dash.shoveTimer -= delta;
    if (dash.shoveTimer <= 0) {
      dash.shoveTimer = 0.26;
      dealSkillDamage(target, 50, {
        kind: "melee",
        source: fighter,
        skill: "绿色性侵",
        fromActive: true,
        activeId: "zc",
        deferVictory: true
      });
      addFloatingText(target.x, target.y - 64, "-50", "#ffffff", 18, 0.8);
      addSparks(target.x, target.y, fighter.char.color, 6, 120);
      const push = dash.shoveDir * 26;
      fighter.x = clamp(fighter.x + Math.cos(dash.baseAngle) * push, FIELD.left + fighter.r, FIELD.right - fighter.r);
      fighter.y = clamp(fighter.y + Math.sin(dash.baseAngle) * push, FIELD.top + fighter.r, FIELD.bottom - fighter.r);
      dash.shoveDir *= -1;
      dash.shoves -= 1;
      if (dash.shoves <= 0) {
        const away = Math.atan2(target.y - fighter.y, target.x - fighter.x);
        target.zcFlungAngle = away;
        target.zcFlungTimer = 5;
        target.zcFlungSpeed = 780;
        target.zcFlungWallDamage = 12.5;
        addFloatingText(target.x, target.y - 84, "顶飞！", "#c8ffd6", 20, 1.1);
        addShockwave(target.x, target.y, fighter.char.color, 82, 2.2);
        checkVictory();
        endDash(fighter);
      }
    }
  }

  function updateZcSpin(fighter, delta) {
    const dash = fighter.dash;
    if (!dash) {
      return;
    }
    const target = dash.target;
    if (!target || target.hp <= 0) {
      endDash(fighter);
      return;
    }

    if (dash.phase === "lock") {
      dash.baseAngle = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      fighter.facing = dash.baseAngle;
      fighter.vx = 0;
      fighter.vy = 0;
      dash.timer -= delta;
      if (dash.timer <= 0) {
        dash.phase = "dash";
        addShockwave(fighter.x, fighter.y, fighter.char.color, 62, 2.2);
      }
      return;
    }

    if (dash.phase === "dash") {
      const slow = fighterStraitSlowFactor(fighter);
      fighter.x += Math.cos(dash.baseAngle) * MELEE_DASH_SPEED * delta * slow;
      fighter.y += Math.sin(dash.baseAngle) * MELEE_DASH_SPEED * delta * slow;
      fighter.facing = dash.baseAngle;
      dash.dashTimer -= delta;
      const distance = Math.hypot(target.x - fighter.x, target.y - fighter.y);
      if (distance < fighter.r + target.r + 8) {
        dash.phase = "spin";
        dash.spinProgress = 0;
        dash.spinAngleBase = Math.atan2(target.y - fighter.y, target.x - fighter.x);
        dash.spinRadius = fighter.r + target.r + 8;
        fighter.vx = 0;
        fighter.vy = 0;
        addFloatingText(target.x, target.y - 84, "飞天大旋转！", fighter.char.light, 22, 1.3);
      } else if (dash.dashTimer <= 0) {
        endDash(fighter);
      }
      return;
    }

    fighter.vx = 0;
    fighter.vy = 0;
    target.vx = 0;
    target.vy = 0;
    target.stunTimer = Math.max(target.stunTimer, 0.12);
    dash.spinProgress += delta;
    const progress = clamp(dash.spinProgress / dash.spinDuration, 0, 1);
    const angle = dash.spinAngleBase + progress * TAU * 3;
    target.x = fighter.x + Math.cos(angle) * dash.spinRadius;
    target.y = fighter.y + Math.sin(angle) * dash.spinRadius;
    addSparks(target.x, target.y, fighter.char.color, 3, 60);

    if (dash.spinProgress >= dash.spinDuration) {
      target.stunTimer = 0;
      const away = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      target.vx = Math.cos(away) * 780;
      target.vy = Math.sin(away) * 780;
      target.zcFlungAngle = away;
      target.zcFlungTimer = 5;
      target.zcFlungSpeed = 780;
      target.zcFlungWallDamage = 25;
      target.slowTimer = Math.max(target.slowTimer, 10);
      target.slowFactor = Math.min(target.slowFactor, 0.55);
      target.skillCooldown += 2;
      addFloatingText(target.x, target.y - 90, "甩飞！", "#c8ffd6", 24, 1.4);
      addShockwave(fighter.x, fighter.y, fighter.char.color, 120, 3);
      endDash(fighter);
    }
  }

  function startLutouSkill(fighter) {
    if (game.over || fighter.hp <= 0) {
      return false;
    }
    const target = primaryTargetFor(fighter) || enemyOf(fighter);
    if (!target) {
      return false;
    }
    fighter.dash = {
      kind: "lutou",
      phase: "lock",
      target,
      timer: 1,
      dashTimer: 0.8,
      hit: false,
      flyIndex: 0,
      flyTimer: 0,
      baseAngle: Math.atan2(target.y - fighter.y, target.x - fighter.x)
    };
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.superflyScale = 1;
    fighter.facing = fighter.dash.baseAngle;
    addFloatingText(target.x, target.y - 76, "锁定", fighter.char.color, 17, 0.85);
    return true;
  }

  function updateLutouSkill(fighter, delta) {
    const dash = fighter.dash;
    if (!dash) {
      return;
    }
    const target = dash.target;
    if (!target || target.hp <= 0) {
      fighter.superflyScale = 1;
      endDash(fighter);
      return;
    }

    if (dash.phase === "lock") {
      dash.baseAngle = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      fighter.facing = dash.baseAngle;
      fighter.vx = 0;
      fighter.vy = 0;
      dash.timer -= delta;
      if (dash.timer <= 0) {
        dash.phase = "dash";
        addShockwave(fighter.x, fighter.y, fighter.char.color, 60, 2);
      }
      return;
    }

    if (dash.phase === "dash") {
      const slow = fighterStraitSlowFactor(fighter);
      fighter.x += Math.cos(dash.baseAngle) * MELEE_DASH_SPEED * delta * slow;
      fighter.y += Math.sin(dash.baseAngle) * MELEE_DASH_SPEED * delta * slow;
      fighter.facing = dash.baseAngle;
      dash.dashTimer -= delta;
      const distance = Math.hypot(target.x - fighter.x, target.y - fighter.y);
      if (distance < fighter.r + target.r + 8) {
        dash.phase = "fly";
        dash.flyIndex = 0;
        dash.flyTimer = 0.5;
        fighter.vx = 0;
        fighter.vy = 0;
        target.vx = 0;
        target.vy = 0;
        addFloatingText(target.x, target.y - 84, "超飞！", fighter.char.light, 22, 1.2);
      } else if (dash.dashTimer <= 0) {
        fighter.superflyScale = 1;
        endDash(fighter);
      }
      return;
    }

    fighter.vx = 0;
    fighter.vy = 0;
    target.vx = 0;
    target.vy = 0;
    target.stunTimer = Math.max(target.stunTimer, 0.12);
    dash.flyTimer -= delta;
    const cycleProgress = clamp(1 - Math.max(0, dash.flyTimer) / 0.5, 0, 1);
    fighter.superflyScale = 1 + 0.3 * Math.sin(cycleProgress * Math.PI);
    if (dash.flyTimer <= 0) {
      dash.flyIndex += 1;
      const damages = [100, 75, 50];
      const dmg = damages[Math.min(dash.flyIndex - 1, damages.length - 1)];
      dealSkillDamage(target, dmg, {
        kind: "melee",
        source: fighter,
        skill: "超飞",
        fromActive: true,
        activeId: "lutou",
        deferVictory: true
      });
      addFloatingText(target.x, target.y - 64, `-${dmg}`, "#ffffff", 18, 0.8);
      addSparks(target.x, target.y, fighter.char.color, 7, 130);
      if (dash.flyIndex >= 3) {
        target.skillCooldown += 2;
        fighter.superflyScale = 1;
        addFloatingText(target.x, target.y - 92, "CD+2", "#d1f0ff", 16, 1.0);
        checkVictory();
        endDash(fighter);
        return;
      }
      dash.flyTimer = 0.5;
    }
  }

  function stealLutouSkill(thief, victim) {
    if (!thief || !victim || thief.char.id !== "lutou" || game.over) {
      return;
    }
    thief.passiveCooldown = passiveCooldownFor(thief, 60);
    const type = Math.random() < 0.5 ? "active" : "passive";
    const skillName = type === "active" ? victim.char.active.name : (victim.char.passive ? victim.char.passive.name : "被动");
    thief.stolenSkill = { type, id: victim.char.id, timer: 20 };
    if (type === "active") {
      victim.silenceTimer = Math.max(victim.silenceTimer, 20);
    } else {
      victim.passiveSealTimer = Math.max(victim.passiveSealTimer, 20);
    }
    addFloatingText(thief.x, thief.y - 92, "受着！", "#d1f0ff", 24, 1.3);
    addFloatingText(thief.x, thief.y - 112, `偷走${type === "active" ? "主动" : "被动"}：${skillName}`, "#bfe8ff", 14, 1.2);
  }

  function startMeleeSkill(fighter, config) {
    if (game.over || fighter.hp <= 0) {
      return false;
    }

    const target = primaryTargetFor(fighter) || enemyOf(fighter);
    if (!target) {
      return false;
    }

    fighter.dash = {
      kind: "melee",
      phase: "lock",
      config,
      target,
      cyclesLeft: config.cycles || 1,
      timer: settings.legacyProjectiles ? 1 : (config.lockDuration || 0),
      facing: Math.atan2(target.y - fighter.y, target.x - fighter.x),
      hit: false
    };
    config.activeId = config.activeId || fighter.currentActiveId;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = Math.atan2(target.y - fighter.y, target.x - fighter.x);
    addFloatingText(target.x, target.y - 76, "锁定", fighter.char.color, 17, 0.85);
    return true;
  }

  function resumeAfterDash(fighter, target) {
    const enemy = target || enemyOf(fighter);
    let angle = randomBetween(0, TAU);
    if (enemy) {
      angle = Math.atan2(fighter.y - enemy.y, fighter.x - enemy.x);
    }
    fighter.vx = Math.cos(angle) * 300;
    fighter.vy = Math.sin(angle) * 300;
    fighter.dash = null;
    enforceFighterSpeed(fighter);
  }

  function beginMeleeLock(fighter, dash, target) {
    dash.target = target;
    dash.phase = "lock";
    dash.timer = dash.config.lockDuration || 0;
    dash.hit = false;
    fighter.vx = 0;
    fighter.vy = 0;
    if (target) {
      dash.facing = Math.atan2(target.y - fighter.y, target.x - fighter.x);
      fighter.facing = dash.facing;
      addFloatingText(target.x, target.y - 76, "锁定", fighter.char.color, 16, 0.8);
    }
  }

  function startMeleeDashPhase(fighter, dash) {
    dash.phase = "dash";
    dash.timer = dash.config.dashDuration || 1;
    dash.hit = false;
    if (dash.target && dash.target.hp > 0) {
      dash.facing = Math.atan2(dash.target.y - fighter.y, dash.target.x - fighter.x);
    }
    fighter.facing = dash.facing;
    addShockwave(fighter.x, fighter.y, fighter.char.color, 58, 2);
  }

  function finishMeleeDashCycle(fighter, dash) {
    dash.cyclesLeft -= 1;
    if (dash.cyclesLeft > 0 && !game.over) {
      const nextTarget = primaryTargetFor(fighter) || enemyOf(fighter);
      if (nextTarget) {
        beginMeleeLock(fighter, dash, nextTarget);
        return;
      }
    }

    if (dash.config.onFinish) {
      dash.config.onFinish();
    }
    if (fighter.char.id === "xiaotou") {
      fighter.dashInvincible = false;
    }
    resumeAfterDash(fighter, dash.target);
  }

  function updateMeleeSkill(fighter, delta) {
    const dash = fighter.dash;
    if (!dash) {
      return;
    }

    if (dash.phase === "lock") {
      if (dash.target && dash.target.hp > 0) {
        dash.facing = Math.atan2(dash.target.y - fighter.y, dash.target.x - fighter.x);
        fighter.facing = dash.facing;
      } else {
        dash.target = primaryTargetFor(fighter) || enemyOf(fighter);
      }
      dash.timer -= delta;
      if (dash.timer <= 0) {
        if (!dash.target || dash.target.hp <= 0) {
          dash.target = primaryTargetFor(fighter) || enemyOf(fighter);
        }
        if (!dash.target) {
          finishMeleeDashCycle(fighter, dash);
          return;
        }
        startMeleeDashPhase(fighter, dash);
      }
      return;
    }

    dash.timer -= delta;
    const dashSlow = fighterStraitSlowFactor(fighter);
    fighter.x += Math.cos(dash.facing) * MELEE_DASH_SPEED * delta * dashSlow;
    fighter.y += Math.sin(dash.facing) * MELEE_DASH_SPEED * delta * dashSlow;
    fighter.facing = dash.facing;

    let hitWall = false;
    if (fighter.x < FIELD.left + fighter.r) {
      fighter.x = FIELD.left + fighter.r;
      hitWall = true;
    } else if (fighter.x > FIELD.right - fighter.r) {
      fighter.x = FIELD.right - fighter.r;
      hitWall = true;
    }
    if (fighter.y < FIELD.top + fighter.r) {
      fighter.y = FIELD.top + fighter.r;
      hitWall = true;
    } else if (fighter.y > FIELD.bottom - fighter.r) {
      fighter.y = FIELD.bottom - fighter.r;
      hitWall = true;
    }

    if (!dash.hit) {
      const targets = enemyTargetsFor(fighter);
      for (const target of targets) {
        if (!target || target.hp <= 0) {
          continue;
        }
        const distance = Math.hypot(fighter.x - target.x, fighter.y - target.y);
        if (distance > fighter.r + target.r + 8) {
          continue;
        }

        dash.hit = true;
        if (fighter.char.id === "xiaotou") {
          fighter.dashInvincible = false;
        }
        const damage = typeof dash.config.damage === "function"
          ? dash.config.damage(target)
          : dash.config.damage;
        const result = dealSkillDamage(target, damage, {
          kind: "melee",
          source: fighter,
          skill: dash.config.skill,
          fromActive: dash.config.fromActive !== false,
          activeId: dash.config.activeId,
          deferVictory: true
        });

        if (result.connected && target.char && dash.config.selfDamageOnHit) {
          applySelfDamage(fighter, dash.config.selfDamageOnHit, true);
        }
        if (dash.config.onHit) {
          dash.config.onHit(target, result);
        }
        addShockwave(target.x, target.y, fighter.char.color, 72, 2);
        checkVictory();
        break;
      }
    }

    if (dash.timer <= 0 || hitWall) {
      finishMeleeDashCycle(fighter, dash);
    }
  }

  function startPursuitSkill(fighter, target) {
    if (!target) {
      return;
    }
    fighter.dash = {
      kind: "pursuit",
      target,
      timer: 0.8,
      duration: 0.8,
      hit: false
    };
    fighter.vx = 0;
    fighter.vy = 0;
    addSkillBanner("对吗?!!", fighter.char.color, fighter.player);
    addFloatingText(fighter.x, fighter.y - 82, "姥姥没了……", "#ffd7e4", 22, 1.3);
  }

  function updatePursuitSkill(fighter, delta) {
    const dash = fighter.dash;
    if (!dash) {
      return;
    }
    const target = dash.target;
    if (!target || target.hp <= 0) {
      fighter.dash = null;
      resumeAfterDash(fighter);
      return;
    }

    const dx = target.x - fighter.x;
    const dy = target.y - fighter.y;
    const distance = Math.hypot(dx, dy) || 1;
    const pursuitSlow = fighterStraitSlowFactor(fighter);
    fighter.x += (dx / distance) * 1500 * delta * pursuitSlow;
    fighter.y += (dy / distance) * 1500 * delta * pursuitSlow;
    fighter.facing = Math.atan2(dy, dx);
    dash.timer -= delta;
    const afterDistance = Math.hypot(target.x - fighter.x, target.y - fighter.y);

    if (!dash.hit && afterDistance < fighter.r + target.r + 18) {
      dash.hit = true;
      dealSkillDamage(target, 250, {
        kind: "melee",
        source: fighter,
        skill: "对吗?!!",
        fromActive: false
      });
      addFloatingText(target.x, target.y - 90, "对吗?!!", fighter.char.color, 32, 1.4);
      addShockwave(target.x, target.y, fighter.char.color, 110, 3);
    }

    if (dash.hit || dash.timer <= 0) {
      fighter.dash = null;
      resumeAfterDash(fighter, target);
    }
  }

  function startDingdingWhip(fighter) {
    if (fighter.dingdingTriggered || game.over || fighter.hp <= 0) {
      return;
    }
    fighter.dingdingTriggered = true;
    fighter.slowTimer = Math.max(fighter.slowTimer, 9999);
    fighter.slowFactor = Math.min(fighter.slowFactor, 0.75);
    fighter.dingdingDrainTimer = 1;
    const target = enemyOf(fighter);
    if (!target) {
      return;
    }
    fighter.whip = {
      target,
      remaining: 5,
      timer: 0.2,
      damage: 125
    };
    fighter.dash = null;
    fighter.vx = 0;
    fighter.vy = 0;
    addFloatingText(fighter.x, fighter.y - 88, "你踩到我甲沟炎了！！", "#ffb347", 22, 2.0);
    addSkillBanner("甲沟炎", fighter.char.color, fighter.player);
    addShockwave(fighter.x, fighter.y, fighter.char.color, 88, 2.5);
  }

  function updateDingdingWhip(fighter, delta) {
    const whip = fighter.whip;
    if (!whip) {
      return;
    }
    whip.timer -= delta;
    if (whip.timer > 0) {
      return;
    }
    if (!whip.target || whip.target.hp <= 0) {
      whip.target = enemyOf(fighter);
    }
    if (!whip.target) {
      fighter.whip = null;
      return;
    }

    const target = whip.target;
    const angle = Math.atan2(target.y - fighter.y, target.x - fighter.x);
    fighter.x = clamp(
      target.x - Math.cos(angle) * (fighter.r + target.r + 4),
      FIELD.left + fighter.r,
      FIELD.right - fighter.r
    );
    fighter.y = clamp(
      target.y - Math.sin(angle) * (fighter.r + target.r + 4),
      FIELD.top + fighter.r,
      FIELD.bottom - fighter.r
    );
    fighter.facing = angle;
    dealSkillDamage(target, whip.damage || 125, {
      kind: "passive",
      source: fighter,
      skill: "甲沟炎",
      fromActive: false
    });
    addFloatingText(target.x, target.y - 62, `鞭腿 -${whip.damage || 125}`, "#ffcf7d", 18, 0.8);
    addShockwave(target.x, target.y, fighter.char.color, 58, 1.5);
    whip.damage = Math.max(0, (whip.damage || 125) - 25);
    whip.remaining -= 1;
    whip.timer = 0.27;

    if (whip.remaining <= 0) {
      fighter.whip = null;
      resumeAfterDash(fighter, target);
    }
  }

  function updateDash(fighter, delta) {
    const dash = fighter.dash;
    if (!dash) {
      return;
    }

    if (dash.kind === "melee") {
      updateMeleeSkill(fighter, delta);
      return;
    }
    if (dash.kind === "zc") {
      updateZcSkill(fighter, delta);
      return;
    }
    if (dash.kind === "zcspin") {
      updateZcSpin(fighter, delta);
      return;
    }
    if (dash.kind === "lutou") {
      updateLutouSkill(fighter, delta);
      return;
    }
    if (dash.kind === "pursuit") {
      updatePursuitSkill(fighter, delta);
      return;
    }
    if (dash.kind === "zhubiStep") {
      updateZhubiStep(fighter, delta);
      return;
    }

    if (dash.kind === "chen") {
      if (dash.phase === "pause") {
        dash.timer -= delta;
        if (dash.timer <= 0) {
          if (dash.step >= 3) {
            startChenSquat(fighter);
            return;
          }
          const target = enemyOf(fighter);
          if (!target || target.hp <= 0) {
            endDash(fighter);
            return;
          }
          dash.step += 1;
          dash.phase = "move";
          dash.timer = dash.duration;
          dash.hit = false;
          dash.startX = fighter.x;
          dash.startY = fighter.y;
          dash.endX = target.x;
          dash.endY = target.y;
          addShockwave(fighter.x, fighter.y, fighter.char.color, 48, 1.5);
        }
        return;
      }

      dash.timer -= delta;
      const progress = clamp(1 - dash.timer / dash.duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      fighter.x = lerp(dash.startX, dash.endX, eased);
      fighter.y = lerp(dash.startY, dash.endY, eased);

      const target = enemyOf(fighter);
      if (target && !dash.hit) {
        const distance = Math.hypot(fighter.x - target.x, fighter.y - target.y);
        if (distance < fighter.r + target.r + 10) {
          dash.hit = true;
          const result = dealSkillDamage(target, 100, {
            kind: "dash",
            source: fighter,
            skill: "四凤三件套",
            deferVictory: true
          });
          if (result.connected) {
            applySelfDamage(fighter, 50, true);
          }
          checkVictory();
        }
      }

      if (dash.timer <= 0) {
        if (target && !dash.hit) {
          const distance = Math.hypot(fighter.x - target.x, fighter.y - target.y);
          if (distance < fighter.r + target.r + 18) {
            const result = dealSkillDamage(target, 100, {
              kind: "dash",
              source: fighter,
              skill: "四凤三件套",
              deferVictory: true
            });
            if (result.connected) {
              applySelfDamage(fighter, 50, true);
            }
            checkVictory();
          }
        }
        dash.phase = "pause";
        dash.timer = 0.18;
      }
      return;
    }

    if (dash.kind === "xiaotou") {
      if (dash.phase === "windup") {
        dash.timer -= delta;
        if (dash.timer <= 0) {
          const target = enemyOf(fighter);
          if (!target || target.hp <= 0) {
            endDash(fighter);
            return;
          }
          dash.phase = "move";
          dash.timer = dash.duration;
          dash.startX = fighter.x;
          dash.startY = fighter.y;
          dash.endX = target.x;
          dash.endY = target.y;
          addShockwave(fighter.x, fighter.y, fighter.char.color, 54, 2);
        }
        return;
      }

      dash.timer -= delta;
      const progress = clamp(1 - dash.timer / dash.duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      fighter.x = lerp(dash.startX, dash.endX, eased);
      fighter.y = lerp(dash.startY, dash.endY, eased);

      const target = enemyOf(fighter);
      if (target && !dash.hit) {
        const distance = Math.hypot(fighter.x - target.x, fighter.y - target.y);
        if (distance < fighter.r + target.r + 12 || dash.timer <= 0) {
          dash.hit = true;
          const damage = 250 + fighter.lowHpStacks * 100;
          dealSkillDamage(target, damage, {
            kind: "dash",
            source: fighter,
            skill: "我直接打你"
          });
        }
      }

      if (dash.timer <= 0) {
        endDash(fighter);
      }
      return;
    }

    if (dash.kind === "liujin") {
      const target = enemyOf(fighter);
      if (!target || target.hp <= 0) {
        endDash(fighter);
        return;
      }

      const dx = target.x - fighter.x;
      const dy = target.y - fighter.y;
      const distance = Math.hypot(dx, dy) || 1;
      const speed = 1450;
      fighter.x += (dx / distance) * speed * delta;
      fighter.y += (dy / distance) * speed * delta;
      dash.timer -= delta;

      if (!dash.hit && (distance < fighter.r + target.r + 18 || dash.timer <= 0)) {
        if (dash.timer <= 0) {
          const snapDistance = fighter.r + target.r + 4;
          fighter.x = target.x - (dx / distance) * snapDistance;
          fighter.y = target.y - (dy / distance) * snapDistance;
        }
        dash.hit = true;
        dealSkillDamage(target, 250, {
          kind: "dash",
          source: fighter,
          skill: "对吗?!!"
        });
        addFloatingText(target.x, target.y - 88, "对吗?!!", fighter.char.color, 30, 1.3);
        addShockwave(target.x, target.y, fighter.char.color, 110, 3);
      }

      if (dash.hit || dash.timer <= 0) {
        endDash(fighter);
      }
    }
  }

  function applySelfDamage(fighter, amount, deferVictory = false) {
    if (fighter.hp <= 0) {
      return;
    }
    fighter.hp = Math.max(0, fighter.hp - amount);
    fighter.hitFlash = 0.6;
    addFloatingText(fighter.x + randomBetween(-8, 8), fighter.y - 48, `-${amount}`, "#ff8a8a", 17, 0.85);
    addSparks(fighter.x, fighter.y, "#ff8a8a", 5, 100);
    updateXiaotouPassive(fighter);
    if (!deferVictory) {
      checkVictory();
    }
  }

  function updateXiaotouPassive(fighter) {
    if (fighter.char.id !== "xiaotou") {
      return;
    }
    const stacks = fighter.hp < 500
      ? Math.min(4, Math.max(0, Math.floor((500 - fighter.hp) / 100)))
      : 0;
    if (stacks > fighter.lowHpStacks) {
      fighter.lowHpStacks = stacks;
      addFloatingText(fighter.x, fighter.y - 68, `残血增伤 +${stacks * 100}`, "#b9ffd7", 18, 1.1);
      addShockwave(fighter.x, fighter.y, "#75e6a6", 72, 2);
    }
  }

  function interruptChenSquat(fighter, meta) {
    if (fighter.char.id !== "chenjinguo" || !fighter.squat) {
      return;
    }

    fighter.squat = false;
    fighter.healTimer = 0;
    fighter.urineTimer = 0;
    addFloatingText(fighter.x, fighter.y - 82, "蹲坑被打断", "#ffd09a", 20, 1.0);

    const source = meta && meta.source;
    const angle = source
      ? Math.atan2(fighter.y - source.y, fighter.x - source.x)
      : randomBetween(0, TAU);
    fighter.vx = Math.cos(angle) * 290;
    fighter.vy = Math.sin(angle) * 290;
    enforceFighterSpeed(fighter);
  }

  function applyPoison(target, source, duration = 5) {
    if (!target || !target.char || target.hp <= 0) {
      return;
    }
    const durationMul = game.mode === "tower" && target.teamId === "blue"
      ? 1 + towerState.buffs.duration
      : 1;
    const total = duration * durationMul;
    const ticks = Math.max(2, Math.round(total / 2.5));
    const interval = total / ticks;
    target.poison = {
      ticksLeft: ticks,
      tickTimer: interval,
      tickInterval: interval,
      source
    };
    addFloatingText(target.x, target.y - 70, "中毒", "#b9ff7f", 19, 1.0);
  }

  function applyBleed(target, seconds) {
    if (!target || !target.char || target.hp <= 0) {
      return;
    }
    if (game.mode === "boss" && target.char.id === "boss_jiang" && game.boss && !game.boss.inArena) {
      return;
    }
    target.bleedTimer = Math.max(target.bleedTimer || 0, seconds);
    target.bleedTick = 1;
    addFloatingText(target.x, target.y - 70, "流血 4秒", "#ff9c9c", 18, 1.0);
  }

  function damageSoldier(soldier, amount, meta) {
    if (!soldier || soldier.hp <= 0) {
      return { connected: false, amount: 0 };
    }
    const friendly = meta && meta.source && soldier.owner && isFriendlyPair(meta.source, soldier.owner);
    if (friendly && !game.friendlyFire) {
      return { connected: false, amount: 0, friendlyBlocked: true };
    }
    const damage = Math.max(0, Math.round(amount));
    if (friendly && game.friendlyFire) {
      if (game.mode === "multi") {
        bumpAchievementStat("friendly");
      }
      playFriendlyFireSound();
    }
    soldier.hp = Math.max(0, soldier.hp - damage);
    addFloatingText(soldier.x + randomBetween(-10, 10), soldier.y - 32, `-${damage}`, "#ffffff", 17, 0.85);
    addSparks(soldier.x, soldier.y, "#a9dcff", 6, 120);
    if (soldier.hp <= 0) {
      addFloatingText(soldier.x, soldier.y - 38, "士兵倒下", "#8fc8ff", 17, 1.0);
      addShockwave(soldier.x, soldier.y, "#8fc8ff", 50, 1.5);
      game.soldiers = game.soldiers.filter((item) => item !== soldier);
    }
    return { connected: true, amount: damage, killed: soldier.hp <= 0 };
  }

  function triggerRengziJumpRope(fighter) {
    if (!fighter || fighter.hp <= 0 || fighter.char.id !== "rengzi") {
      return false;
    }
    if (fighter.jumpRope > 0
      || fighter.jumpRopeCooldown > 0
      || fighter.passiveSealTimer > 0
      || fighter.stunTimer > 0) {
      return false;
    }
    const duration = 6.5 * (fighter.durationMul || 1);
    fighter.jumpRope = duration;
    fighter.jumpRopeCooldown = passiveCooldownFor(fighter, 26);
    addFloatingText(fighter.x, fighter.y - 70, "自动跳绳！", fighter.char.light, 26, 1.1);
    addFloatingText(fighter.x, fighter.y - 92, "冷却完成自动触发", "#e8dcff", 15, 1.0);
    addShockwave(fighter.x, fighter.y, fighter.char.color, 82, 2.2);
    return true;
  }

  function damageBossUnit(target, amount) {
    if (!target || target.hp <= 0) {
      return { connected: false, amount: 0 };
    }
    const damage = Math.max(0, Math.round(amount));
    target.hp -= damage;
    addSparks(target.x, target.y, "#ffffff", 5, 110);
    addFloatingText(target.x, target.y - target.r, `-${damage}`, "#ffffff", 17, 0.85);
    if (target.hp <= 0) {
      target.dead = true;
      addFloatingText(target.x, target.y - target.r - 16, target.kind === "warship" ? "战舰击沉！" : "击破", "#ffe3a1", 18, 1.1);
    }
    return { connected: true, amount: damage, killed: target.hp <= 0 };
  }

  function dealSkillDamage(target, rawDamage, meta = {}) {
    if (!target || game.over || target.hp <= 0) {
      return { connected: false, amount: 0 };
    }

    if (!target.char) {
      if (game.boss && (game.boss.units.includes(target) || target === game.boss.warship)) {
        return damageBossUnit(target, rawDamage);
      }
      if (meta.source && target.owner && isFriendlyPair(meta.source, target.owner) && !game.friendlyFire) {
        return { connected: false, amount: 0, friendlyBlocked: true };
      }
      return damageSoldier(target, rawDamage, meta);
    }

    const friendly = isFriendlyPair(meta.source, target);
    if (friendly && !game.friendlyFire) {
      return { connected: false, amount: 0, friendlyBlocked: true };
    }

    if (game.mode === "boss"
      && target.char
      && target.char.id === "boss_jiang"
      && game.boss
      && !game.boss.inArena) {
      addFloatingText(target.x, target.y - 80, "海峡阻挡", "#9ce7ff", 16, 0.8);
      return { connected: false, amount: 0, avoided: true };
    }

    if (target.char.id === "xiaotou" && target.dashInvincible && target.dash) {
      addFloatingText(target.x, target.y - 76, "突进无敌", "#c9ffe0", 18, 0.8);
      return { connected: false, amount: 0, avoided: true };
    }

    if (isSmokeProtected(target) && isSkillDamage(meta)) {
      addFloatingText(target.x, target.y - 76, "烟雾掠过", "#b9fff3", 18, 0.9);
      return { connected: false, amount: 0, avoided: true };
    }

    if (
      target.char.id === "jige"
      && meta.kind === "projectile"
      && target.passiveCooldown <= 0
      && Math.random() < 0.5
    ) {
      target.passiveCooldown = passiveCooldownFor(target, 25);
      target.drainBuff += 50;
      target.hitFlash = 0.7;
      if (rawDamage >= target.hp) {
        unlockAchievement("jige_passive");
      }
      addFloatingText(target.x, target.y - 76, "味还中！", target.char.light, 27, 1.2);
      addShockwave(target.x, target.y, target.char.color, 86, 2.5);
      addSparks(target.x, target.y, target.char.color, 14, 180);
      return { connected: false, amount: 0, absorbed: true };
    }

    if (target.char.id === "manba" && target.manbaDefense > 0) {
      target.manbaHitThisDefense = true;
      if (meta.kind === "projectile" && Math.random() < 0.5 && meta.source) {
        fireProjectileAt(target, "orb", meta.source, {
          damage: rawDamage,
          radius: 12,
          fromActive: true,
          skill: "钢门反弹"
        });
        target.manbaDefense = 0;
        addFloatingText(target.x, target.y - 88, "钢门反弹！", "#e8ddff", 20, 1.1);
        return { connected: false, amount: 0, avoided: true };
      }
      if (meta.kind === "dash" && Math.random() < 0.5 && meta.source) {
        applyStun(meta.source, 6, true, target, {
          sealActive: false,
          sealPassive: false,
          cancelSkills: false,
          stopVelocity: false
        });
        meta.source.hp = Math.max(1, meta.source.hp - rawDamage);
        target.manbaDefense = 0;
        addFloatingText(target.x, target.y - 88, "钢门弹开！", "#e8ddff", 20, 1.1);
        return { connected: false, amount: 0, avoided: true };
      }
    }

    if (target.char.id === "zhubi"
      && meta.source
      && meta.source !== target
      && (meta.kind === "projectile" || meta.kind === "melee" || meta.kind === "dash")
      && target.zhubiReflectCooldown <= 0
      && target.passiveSealTimer <= 0
      && target.hp > 0
      && Math.random() < 0.3) {
      target.zhubiReflectCooldown = passiveCooldownFor(target, 30);
      target.zhubiLinChongTimer = 6;
      target.zhubiLinChongPulse = 0.2;
      if (meta.kind === "projectile") {
        fireProjectileAt(target, "zhubi", meta.source, {
          damage: Math.max(50, Math.round(rawDamage || 100)),
          radius: 14,
          fromActive: false,
          skill: "上梁山去·反弹",
          activeId: "zhubi"
        });
      } else {
        dealSkillDamage(meta.source, rawDamage, {
          kind: "melee",
          source: target,
          skill: "上梁山去·反弹",
          fromActive: false,
          activeId: "zhubi"
        });
        applyKnockback(
          meta.source,
          Math.atan2(meta.source.y - target.y, meta.source.x - target.x),
          700,
          0.35
        );
      }
      addFloatingText(target.x, target.y - 96, "林冲！长矛反弹", "#fff3c3", 22, 1.3);
      addShockwave(target.x, target.y, "#fff3c3", 100, 2.5);
      return { connected: false, amount: 0, reflected: true };
    }

    if (target.char.id === "supergun" && target.passiveCooldown <= 0) {
      const sourceId = meta.source && meta.source.char ? meta.source.char.id : (meta.activeId || "");
      if (meta.kind === "projectile") {
        target.supergunInfuse = {
          kind: "projectile",
          sourceId,
          projectileType: supergunProjectileTypeFor(sourceId)
        };
        target.passiveCooldown = passiveCooldownFor(target, 30);
      } else if (meta.kind === "melee" || meta.kind === "dash") {
        target.supergunInfuse = {
          kind: "melee",
          sourceId
        };
        target.passiveCooldown = passiveCooldownFor(target, 30);
      }
    }

    interruptChenSquat(target, meta);

    let damage = Math.max(0, Math.round(rawDamage * (meta.source && meta.source.damageMul ? meta.source.damageMul : 1)));
    let grandmaShare = 0;
    const grandma = target.grandma;
    if (grandma && grandma.hp > 0 && damage > 0 && (isSkillDamage(meta) || meta.kind === "dash")) {
      grandmaShare = Math.min(Math.max(1, Math.round(damage * 0.3)), grandma.hp);
      damage -= grandmaShare;
      grandma.hp = Math.max(0, grandma.hp - grandmaShare);
      addFloatingText(target.x + 56, target.y + 46, `姥姥 -${grandmaShare}`, "#ffd5e4", 16, 0.9);
      addSparks(target.x + 44, target.y + 32, "#ffb8d2", 5, 90);
    }

    if (target.char.id === "laojiang" && damage > 0) {
      const guards = game.soldiers.filter((soldier) => soldier.owner === target && soldier.hp > 0);
      if (guards.length > 0) {
        let remaining = Math.min(damage, Math.round(damage * 0.15));
        for (let index = 0; index < guards.length && remaining > 0; index += 1) {
          const guard = guards[index];
          const share = Math.min(guard.hp, Math.ceil(remaining / (guards.length - index)));
          if (share <= 0) {
            continue;
          }
          damage -= share;
          remaining -= share;
          guard.hp = Math.max(0, guard.hp - share);
          addFloatingText(guard.x, guard.y - 24, `士兵挡 -${share}`, "#bde8ff", 14, 0.8);
        }
      }
    }

    const hpBefore = target.hp;
    target.hp = Math.max(0, target.hp - damage);
    target.hitFlash = 1;

    if (damage > 0 && hpBefore > 0) {
      if (friendly && game.friendlyFire) {
        playFriendlyFireSound();
      }
      const stacked = game.floatingTexts.filter((text) => (
        text.kind === "damage"
        && text.life > 0.68
        && Math.abs(text.x - target.x) < 90
      )).length;
      addFloatingText(
        target.x + randomBetween(-32, 32),
        target.y - 56 - stacked * 18 + randomBetween(-5, 5),
        `-${damage}`,
        "#ffffff",
        23,
        0.95,
        "damage"
      );
      addSparks(target.x, target.y, (meta.source && meta.source.char.color) || "#ffffff", 10, 210);
      addShockwave(target.x, target.y, (meta.source && meta.source.char.color) || "#ffffff", 68, 2);
    }

    if (target.hp <= 0 && target.char.id === "manba" && !target.manbaRevived && !target.revivePending) {
      target.revivePending = true;
      target.manbaReviveTimer = 2;
      target.hp = 1;
      addFloatingText(target.x, target.y - 100, "见背准备…", "#e8ddff", 22, 1.2);
    } else if (target.hp <= 0 && target.char.id === "manba" && target.revivePending) {
      // 复活读条期间不会被再次击杀
      target.hp = 1;
    }

    if (target.hp > 0 && target.char.id === "zc" && target.passiveCooldown <= 0 && Math.random() < 0.5) {
      target.passiveCooldown = passiveCooldownFor(target, 24);
      addFloatingText(target.x, target.y - 96, "飞天大旋转！", "#c8ffd6", 22, 1.3);
      startZcSpin(target);
    }

    if (target.char.id === "darun"
      && meta.fromActive
      && meta.source
      && meta.source !== target
      && !target.copiedCharacterId
      && target.passiveCooldown <= 0
      && target.hp > 0) {
      const copiedId = meta.activeId || meta.source.char.id;
      if (CHARACTER_MAP.has(copiedId)) {
        target.copiedCharacterId = copiedId;
        target.passiveCooldown = passiveCooldownFor(target, 16);
        const copied = CHARACTER_MAP.get(copiedId);
        addFloatingText(
          target.x,
          target.y - 92,
          target.towerBall ? "学舌：立即释放" : `学舌：${copied.active.name}（立即释放）`,
          "#fff1a3",
          20,
          1.2
        );
        addSkillBanner("学舌 · 立即释放", copied.color, target.player);
        castSkill(target);
      }
    }

    if (meta.source && meta.source.char && meta.source.char.id === "zhaodiao" && meta.source !== target && damage > 0) {
      onZhaodiaoHit(meta.source, target);
    }

    updateXiaotouPassive(target);

    if (grandma && grandma.hp <= 0 && !grandma.triggered && target.hp > 0) {
      grandma.triggered = true;
      const foe = (meta.source && meta.source !== target && meta.source.char)
        ? meta.source
        : enemyOf(target);
      if (foe && foe.char) {
        foe.slowTimer = Math.max(foe.slowTimer, 9999);
        foe.slowFactor = Math.min(foe.slowFactor, 0.7);
        addFloatingText(foe.x, foe.y - 84, "姥姥的怨念 · 本局移速减慢", "#ffd5e4", 18, 1.3);
      }
      const pursuitTarget = primaryTargetFor(target) || enemyOf(target);
      startPursuitSkill(target, pursuitTarget);
    }

    if (!meta.deferVictory) {
      checkVictory();
    }

    return {
      connected: true,
      amount: damage,
      grandmaShare,
      killed: target.hp <= 0
    };
  }

  function checkVictory() {
    if (game.over) {
      return;
    }
    // 曼巴「见背」复活读条期间不判定结束
    if (game.fighters.some((f) => f.char && f.char.id === "manba" && f.revivePending && !f.manbaRevived)) {
      return;
    }
    const redAlive = livingTeamFighters("red");
    const blueAlive = livingTeamFighters("blue");
    if (redAlive.length > 0 && blueAlive.length > 0) {
      return;
    }

    game.over = true;
    game.paused = false;
    game.winnerTeam = redAlive.length > 0 ? "red" : blueAlive.length > 0 ? "blue" : null;
    game.winner = game.winnerTeam
      ? livingTeamFighters(game.winnerTeam).sort((a, b) => b.hp - a.hp)[0] || null
      : null;
    game.resultTimer = 1.2;
    game.resultShown = false;
    pauseBtn.disabled = true;

    for (const fighter of game.fighters) {
      fighter.dash = null;
      fighter.rootTimer = 0;
    }

    addSkillBanner("K.O.", "#ffdf8a", 1);
    addShockwave(WORLD.width / 2, WORLD.height / 2, "#ffdf8a", 220, 4);
    updateStatus();
    settleBet();
    if (game.mode === "boss" && game.winnerTeam === "red") {
      startBossVictoryCutscene();
    } else {
      playBattleEndCue();
    }
    onMatchFinished();
  }

  function isPointInStrait(x, y, strait) {
    return x >= strait.x1
      && x <= strait.x2
      && y >= strait.y - strait.height / 2
      && y <= strait.y + strait.height / 2;
  }

  function fighterStraitSlowFactor(fighter) {
    for (const strait of game.straits) {
      if (strait.owner.teamId !== fighter.teamId && isPointInStrait(fighter.x, fighter.y, strait)) {
        return STRAIT_SLOW;
      }
    }
    return 1;
  }

  function projectileStraitSlowFactor(projectile) {
    for (const strait of game.straits) {
      if (strait.owner.teamId !== projectile.owner.teamId
        && isPointInStrait(projectile.x, projectile.y, strait)) {
        return STRAIT_SLOW;
      }
    }
    return 1;
  }

  function updateAirdrops(delta) {
    for (const drop of game.airdrops) {
      drop.timer -= delta;
      if (drop.timer <= 0) {
        drop.dead = true;
        continue;
      }
      for (const fighter of game.fighters) {
        if (fighter.hp <= 0 || fighter.hp >= fighter.maxHp) {
          continue;
        }
        if (Math.hypot(fighter.x - drop.x, fighter.y - drop.y) < 42) {
          fighter.hp = Math.min(fighter.maxHp, fighter.hp + 150);
          addFloatingText(fighter.x, fighter.y - 74, "+150 空投补给", "#9affb9", 18, 1.1);
          addSparks(fighter.x, fighter.y, "#ffe39a", 9, 150);
          drop.dead = true;
          break;
        }
      }
    }
    game.airdrops = game.airdrops.filter((drop) => !drop.dead);
  }

  function updateDrains(delta) {
    for (const drain of game.drains) {
      if (!drain || !drain.owner || drain.owner.hp <= 0) {
        continue;
      }
      if (Number.isFinite(drain.life)) {
        drain.life -= delta;
        if (drain.life <= 0) {
          drain.dead = true;
          continue;
        }
      }
      for (const target of enemyTargetsFor(drain.owner)) {
        if (!target || target.hp <= 0) {
          continue;
        }
        if (Math.hypot(drain.x - target.x, drain.y - target.y) <= drain.radius + target.r * 0.5) {
          dealSkillDamage(target, 100, {
            kind: "trap",
            source: drain.owner,
            skill: "地漏",
            fromActive: true,
            activeId: "jige"
          });
          applyBleed(target, 4);
          addShockwave(drain.x, drain.y, "#ffd166", 46, 1.6);
          drain.dead = true;
          break;
        }
      }
    }
    game.drains = game.drains.filter((drain) => !drain.dead);
  }

  function updateSmokePools(delta) {
    for (const pool of game.smokePools) {
      if (!pool || !pool.owner || pool.owner.hp <= 0) {
        continue;
      }
      pool.life -= delta;
      if (pool.life <= 0) {
        pool.dead = true;
        continue;
      }
      for (const target of enemyTargetsFor(pool.owner)) {
        if (!target || target.hp <= 0) {
          continue;
        }
        const key = String(target.player || target.teamId || "enemy");
        const cooldown = pool.hitCooldowns[key] || 0;
        if (cooldown > 0) {
          pool.hitCooldowns[key] = Math.max(0, cooldown - delta);
          continue;
        }
        if (Math.hypot(pool.x - target.x, pool.y - target.y) <= pool.radius + target.r * 0.3) {
          pool.hitCooldowns[key] = 1.4;
          applyPoison(target, pool.owner, pool.poisonDuration || 5);
          target.slowTimer = Math.max(target.slowTimer, 3);
          target.slowFactor = Math.min(target.slowFactor, 0.7);
        }
      }
    }
    game.smokePools = game.smokePools.filter((pool) => !pool.dead);
  }

  function updateLightWaves(delta) {
    for (const wave of game.lightWaves) {
      wave.life -= delta;
      wave.radius += (wave.speed || 105) * delta;
      if (wave.life <= 0) {
        wave.dead = true;
        continue;
      }
      for (const enemy of enemyTargetsFor(wave.owner)) {
        if (!enemy || enemy.hp <= 0 || wave.hit.has(enemy)) {
          continue;
        }
        const distance = Math.hypot(enemy.x - wave.x, enemy.y - wave.y);
        if (Math.abs(distance - wave.radius) <= 30) {
          wave.hit.add(enemy);
          dealSkillDamage(enemy, 150, {
            kind: "projectile",
            source: wave.owner,
            skill: "我嗓门不大！",
            fromActive: true,
            activeId: "shaoye"
          });
          addFloatingText(enemy.x, enemy.y - 70, "-150 光波", "#eeddff", 18, 1.0);
        }
      }
    }
    game.lightWaves = game.lightWaves.filter((wave) => !wave.dead);
  }

  function updateDogs(delta) {
    for (const dog of game.dogs) {
      if (!dog.owner || dog.owner.hp <= 0) {
        dog.dead = true;
        continue;
      }
      if (dog.state === "bite") {
        dog.biteTimer -= delta;
        if (dog.biteTimer <= 0) {
          dog.dead = true;
        }
        continue;
      }
      dog.buffer = Math.max(0, dog.buffer - delta);
      dog.wanderAngle += randomBetween(-0.12, 0.12);
      dog.x += Math.cos(dog.wanderAngle) * 82 * delta;
      dog.y += Math.sin(dog.wanderAngle) * 82 * delta;
      if (dog.x <= FIELD.left + 21 || dog.x >= FIELD.right - 21) {
        dog.wanderAngle = Math.PI - dog.wanderAngle;
        dog.x = clamp(dog.x, FIELD.left + 21, FIELD.right - 21);
      }
      if (dog.y <= FIELD.top + 21 || dog.y >= FIELD.bottom - 21) {
        dog.wanderAngle = -dog.wanderAngle;
        dog.y = clamp(dog.y, FIELD.top + 21, FIELD.bottom - 21);
      }
      if (dog.buffer > 0) {
        continue;
      }
      let nearest = null;
      let nearestDist = 280;
      for (const fighter of game.fighters) {
        if (fighter.hp <= 0 || fighter.laughTimer > 0 || fighter.dogBiteTimer > 0) {
          continue;
        }
        const distance = Math.hypot(fighter.x - dog.x, fighter.y - dog.y);
        if (distance < nearestDist) {
          nearest = fighter;
          nearestDist = distance;
        }
      }
      if (!nearest) {
        continue;
      }
      const angle = Math.atan2(nearest.y - dog.y, nearest.x - dog.x);
      dog.x += Math.cos(angle) * 260 * delta;
      dog.y += Math.sin(angle) * 260 * delta;
      if (Math.hypot(nearest.x - dog.x, nearest.y - dog.y) < nearest.r + 24) {
        dog.state = "bite";
        dog.biteTimer = 5;
        nearest.dogBiteTimer = 5;
        nearest.dogBiteTick = 1;
        nearest.vx = 0;
        nearest.vy = 0;
        addFloatingText(nearest.x, nearest.y - 82, "偶买噶撕咬！", "#f0e6c8", 20, 1.2);
      }
    }
    game.dogs = game.dogs.filter((dog) => !dog.dead);
  }

  function updateChickens(delta) {
    for (const chicken of game.chickens) {
      chicken.y += (chicken.vy || 190) * delta;
      if (chicken.y > FIELD.bottom + 24) {
        chicken.dead = true;
        continue;
      }
      for (const fighter of game.fighters) {
        if (fighter.hp <= 0) {
          continue;
        }
        if (Math.hypot(chicken.x - fighter.x, chicken.y - fighter.y) < fighter.r + 16) {
          if (fighter.char.id === "jizhang") {
            fighter.hp = Math.min(fighter.maxHp, fighter.hp + 75);
            addFloatingText(chicken.x, chicken.y - 24, "+75 炸鸡", "#ffe066", 16, 0.9);
          } else {
            fighter.hp = Math.max(0, fighter.hp - 50);
            addFloatingText(chicken.x, chicken.y - 24, "-50 炸鸡", "#ff9c9c", 16, 0.9);
            const host = game.fighters.find((item) => item.char.id === "jizhang" && item.kfcTriggered);
            if (host) {
              host.kfcHits = (host.kfcHits || 0) + 1;
            }
            checkVictory();
          }
          chicken.dead = true;
          break;
        }
      }
    }
    game.chickens = game.chickens.filter((chicken) => !chicken.dead);
  }

  function updateProjectiles(delta) {
    for (const projectile of game.projectiles) {
      if (projectile.dead) {
        continue;
      }

      projectile.age += delta;
      projectile.life -= delta;
      if (projectile.life <= 0) {
        projectile.dead = true;
        continue;
      }

      if (projectile.decayDamage) {
        const progress = clamp(projectile.age / 3, 0, 1);
        projectile.damage = Math.round(500 - 400 * progress);
      }

      if (projectile.decaySpeed) {
        const currentSpeed = Math.hypot(projectile.vx, projectile.vy);
        const nextSpeed = Math.max(55, currentSpeed - 60 * delta);
        const direction = Math.atan2(projectile.vy, projectile.vx);
        projectile.vx = Math.cos(direction) * nextSpeed;
        projectile.vy = Math.sin(direction) * nextSpeed;
        projectile.speed = nextSpeed;
      }

      if (projectile.type === "slipper") {
        projectile.trailTimer = (projectile.trailTimer || 0) - delta;
        if (projectile.trailTimer <= 0) {
          projectile.trailTimer = 0.13;
          game.smokePools.push({
            x: projectile.x,
            y: projectile.y,
            radius: 24,
            life: 1,
            maxLife: 1,
            owner: projectile.owner,
            poisonDuration: 2,
            hitCooldowns: {}
          });
        }
      }

      const slowFactor = projectileStraitSlowFactor(projectile);
      if (settings.legacyProjectiles
        && projectile.target
        && projectile.target.hp > 0
        && !isSmokeProtected(projectile.target)) {
        const dx = projectile.target.x - projectile.x;
        const dy = projectile.target.y - projectile.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0.001) {
          const speed = projectile.speed || PROJECTILE_SPEED;
          projectile.vx = (dx / distance) * speed;
          projectile.vy = (dy / distance) * speed;
        }
      }
      projectile.x += projectile.vx * delta * slowFactor;
      projectile.y += projectile.vy * delta * slowFactor;
      projectile.rotation += projectile.spin * delta;
      const bounced = bounceProjectileOffWalls(projectile);
      if (bounced && projectile.splitOnBounce && projectile.type === "zhaodiao") {
        projectile.bounces += 1;
        if (projectile.bounces === 3) {
          splitZhaodiaoProjectile(projectile);
          projectile.dead = true;
          continue;
        }
      }

      projectile.trail.push({ x: projectile.x, y: projectile.y });
      if (projectile.trail.length > 7) {
        projectile.trail.shift();
      }

      if (projectile.selfHeal && projectile.owner.char.id === "darun" && projectile.owner.hp > 0) {
        const selfDistance = Math.hypot(projectile.x - projectile.owner.x, projectile.y - projectile.owner.y);
        if (selfDistance < projectile.owner.r + projectile.radius) {
          const healed = Math.min(150, projectile.owner.maxHp - projectile.owner.hp);
          projectile.owner.hp += healed;
          addFloatingText(projectile.owner.x, projectile.owner.y - 68, `+${healed}`, "#b9ff9f", 21, 1.0);
          addSparks(projectile.owner.x, projectile.owner.y, "#b9ff9f", 8, 110);
          projectile.dead = true;
          continue;
        }
      }

      const candidates = game.fighters.filter((fighter) => (
        fighter !== projectile.owner
        && fighter.hp > 0
        && (game.friendlyFire || fighter.teamId !== projectile.owner.teamId)
        && !isSmokeProtected(fighter)
      )).sort((a, b) => (
        Math.hypot(projectile.x - a.x, projectile.y - a.y)
        - Math.hypot(projectile.x - b.x, projectile.y - b.y)
      ));

      const hitTarget = candidates.find((fighter) => (
        Math.hypot(projectile.x - fighter.x, projectile.y - fighter.y)
          < projectile.radius + fighter.r
      ));
      if (hitTarget) {
        const result = dealSkillDamage(hitTarget, projectile.damage, {
          kind: "projectile",
          source: projectile.owner,
          skill: projectile.skill,
          fromActive: projectile.fromActive,
          activeId: projectile.activeId
        });

        if (result.connected) {
          if (projectile.onHit) {
            projectile.onHit(hitTarget, result);
          }
          addShockwave(hitTarget.x, hitTarget.y, projectile.owner.char.color, 76, 2);
        }

        // Smoke/absorb/dodge also consumes the projectile; otherwise it could
        // sit inside an immune target and retrigger every frame.
        projectile.dead = true;
      }

      if (!projectile.dead) {
        const enemySoldiers = enemySoldiersOf(projectile.owner).filter((soldier) => (
          Math.hypot(projectile.x - soldier.x, projectile.y - soldier.y)
            < projectile.radius + soldier.r + 12
        ));
        if (enemySoldiers.length > 0) {
          damageSoldier(enemySoldiers[0], projectile.damage, {
            kind: "projectile",
            source: projectile.owner,
            skill: projectile.skill,
            fromActive: projectile.fromActive,
            activeId: projectile.activeId
          });
          projectile.dead = true;
        }
      }

      if (!projectile.dead && projectile.owner.teamId === "red" && game.boss) {
        const hitBossUnit = bossUnitHitTest(projectile.x, projectile.y, projectile.radius, projectile.damage);
        if (hitBossUnit) {
          projectile.dead = true;
        }
      }
    }

    game.projectiles = game.projectiles.filter((projectile) => !projectile.dead);
  }

  function bounceProjectileOffWalls(projectile) {
    const radius = projectile.radius;
    let bounced = false;
    if (projectile.x - radius < FIELD.left) {
      projectile.x = FIELD.left + radius;
      projectile.vx = Math.abs(projectile.vx);
      bounced = true;
    } else if (projectile.x + radius > FIELD.right) {
      projectile.x = FIELD.right - radius;
      projectile.vx = -Math.abs(projectile.vx);
      bounced = true;
    }

    if (projectile.y - radius < FIELD.top) {
      projectile.y = FIELD.top + radius;
      projectile.vy = Math.abs(projectile.vy);
      bounced = true;
    } else if (projectile.y + radius > FIELD.bottom) {
      projectile.y = FIELD.bottom - radius;
      projectile.vy = -Math.abs(projectile.vy);
      bounced = true;
    }
    return bounced;
  }

  function bounceFighterOffWalls(fighter) {
    const left = FIELD.left + fighter.r;
    const right = FIELD.right - fighter.r;
    const top = FIELD.top + fighter.r;
    const bottom = FIELD.bottom - fighter.r;

    if (fighter.x < left) {
      fighter.x = left;
      if (fighter.vx < 0) {
        fighter.vx = -fighter.vx;
        fighter.hitFlash = Math.max(fighter.hitFlash, 0.35);
        addSparks(left, fighter.y, fighter.char.color, 6, 130);
      }
    } else if (fighter.x > right) {
      fighter.x = right;
      if (fighter.vx > 0) {
        fighter.vx = -fighter.vx;
        fighter.hitFlash = Math.max(fighter.hitFlash, 0.35);
        addSparks(right, fighter.y, fighter.char.color, 6, 130);
      }
    }

    if (fighter.y < top) {
      fighter.y = top;
      if (fighter.vy < 0) {
        fighter.vy = -fighter.vy;
        fighter.hitFlash = Math.max(fighter.hitFlash, 0.35);
        addSparks(fighter.x, top, fighter.char.color, 6, 130);
      }
    } else if (fighter.y > bottom) {
      fighter.y = bottom;
      if (fighter.vy > 0) {
        fighter.vy = -fighter.vy;
        fighter.hitFlash = Math.max(fighter.hitFlash, 0.35);
        addSparks(fighter.x, bottom, fighter.char.color, 6, 130);
      }
    }

    // 首领战：斜向海峡不可通过，玩家被限制在海峡左上方
    if (game.mode === "boss" && game.boss && fighter.teamId === "red") {
      const strait = bossStraitGeometry();
      const signed = strait.nx * (fighter.x - strait.x1) + strait.ny * (fighter.y - strait.y1);
      const minSigned = strait.half + fighter.r + 14;
      if (signed < minSigned) {
        const push = minSigned - signed;
        fighter.x = clamp(fighter.x + strait.nx * push, FIELD.left + fighter.r, FIELD.right - fighter.r);
        fighter.y = clamp(fighter.y + strait.ny * push, FIELD.top + fighter.r, FIELD.bottom - fighter.r);
        const vn = fighter.vx * strait.nx + fighter.vy * strait.ny;
        if (vn < 0) {
          fighter.vx -= 2 * vn * strait.nx;
          fighter.vy -= 2 * vn * strait.ny;
        }
      }
    }
  }

  function enforceFighterSpeed(fighter) {
    const speed = Math.hypot(fighter.vx, fighter.vy);
    if (speed < 0.001) {
      fighter.vx = fighter.baseVx;
      fighter.vy = fighter.baseVy;
      return;
    }
    if (speed < MIN_FIGHTER_SPEED || speed > MAX_FIGHTER_SPEED) {
      const target = clamp(speed, MIN_FIGHTER_SPEED, MAX_FIGHTER_SPEED);
      const scale = target / speed;
      fighter.vx *= scale;
      fighter.vy *= scale;
    }
  }

  function createStrait(fighter) {
    if (fighter.straitTriggered || game.over) {
      return;
    }
    fighter.straitTriggered = true;
    game.straits.push({
      owner: fighter,
      x1: FIELD.left,
      x2: FIELD.right,
      y: WORLD.height / 2,
      height: STRAIT_THICKNESS,
      color: "#5cd6ff"
    });
    addSkillBanner("抬腕海峡", fighter.char.color, fighter.player);
    addFloatingText(fighter.x, fighter.y - 86, "海岛奇兵 · 海峡展开", "#9ce7ff", 20, 1.4);
    addShockwave(WORLD.width / 2, WORLD.height / 2, "#5cd6ff", 180, 3);
  }

  function checkDogTrip() {
    const dog = game.fighters.find((fighter) => fighter.char.id === "dagou" && fighter.hp > 0);
    if (!dog || game.over) {
      return;
    }
    const enemy = enemyOf(dog);
    if (!enemy || enemy.hp <= 0) {
      return;
    }
    const distance = Math.hypot(dog.x - enemy.x, dog.y - enemy.y);
    if (dog.passiveCooldown > 0
      || dog.stunTimer > 0
      || dog.passiveSealTimer > 0
      || distance > 152) {
      return;
    }

    const duration = enemy.char.id === "dingding" ? 8 : 6;
    dealSkillDamage(enemy, 150, {
      kind: "passive",
      source: dog,
      skill: "绊倒",
      fromActive: false,
      deferVictory: true
    });
    applyStun(enemy, duration, false, dog);
    dog.passiveCooldown = passiveCooldownFor(dog, 40);
    addSkillBanner("绊倒", dog.char.color, dog.player);
    addFloatingText(dog.x, dog.y + 34, "🦶", "#ffe39a", 24, 1.1);
    addFloatingText(enemy.x, enemy.y - 84, `绊倒 ${duration}s`, "#ffe39a", 22, 1.2);
    checkVictory();
  }

  function updateFighter(fighter, delta) {
    fighter.hitFlash = Math.max(0, fighter.hitFlash - delta * 3.4);
    fighter.castFlash = Math.max(0, fighter.castFlash - delta * 3.2);

    fighter.stunTimer = Math.max(0, fighter.stunTimer - delta);
    fighter.silenceTimer = Math.max(0, fighter.silenceTimer - delta);
    fighter.passiveSealTimer = Math.max(0, fighter.passiveSealTimer - delta);
    fighter.freezeTimer = Math.max(0, fighter.freezeTimer - delta);
    if (fighter.slowTimer > 0) {
      fighter.slowTimer = Math.max(0, fighter.slowTimer - delta);
      if (fighter.slowTimer <= 0) {
        fighter.slowFactor = 1;
      }
    }

    if (fighter.danceTimer > 0) {
      fighter.vx = 0;
      fighter.vy = 0;
    }

    if (fighter.dormWatchTimer > 0 || fighter.dormCorpseTimer > 0) {
      fighter.vx = 0;
      fighter.vy = 0;
    }

    if (fighter.shaoyeShakeTimer > 0) {
      fighter.shaoyeShakeTimer = Math.max(0, fighter.shaoyeShakeTimer - delta);
      fighter.vx = 0;
      fighter.vy = 0;
      const baseX = Number.isFinite(fighter.shaoyeShakeX) ? fighter.shaoyeShakeX : fighter.x;
      const baseY = Number.isFinite(fighter.shaoyeShakeY) ? fighter.shaoyeShakeY : fighter.y;
      fighter.x = clamp(baseX + randomBetween(-3, 3), FIELD.left + fighter.r, FIELD.right - fighter.r);
      fighter.y = clamp(baseY + randomBetween(-3, 3), FIELD.top + fighter.r, FIELD.bottom - fighter.r);
    }

    if (fighter.char.id === "dingding" && fighter.dingdingTriggered && fighter.hp > 0 && !game.over) {
      fighter.dingdingDrainTimer = (fighter.dingdingDrainTimer === undefined ? 1 : fighter.dingdingDrainTimer) - delta;
      if (fighter.dingdingDrainTimer <= 0) {
        fighter.dingdingDrainTimer += 1;
        fighter.hp = Math.max(0, fighter.hp - 10);
        addFloatingText(fighter.x + randomBetween(-6, 6), fighter.y - 62, "-10 甲沟炎", "#ffb347", 13, 0.7);
        if (fighter.hp <= 0) {
          checkVictory();
        }
      }
    }

    if (fighter.stolenSkill) {
      fighter.stolenSkill.timer -= delta;
      if (fighter.stolenSkill.timer <= 0) {
        addFloatingText(fighter.x, fighter.y - 96, "技能返还", "#d1f0ff", 16, 1.0);
        fighter.stolenSkill = null;
      }
    }

    if (fighter.laughTimer > 0) {
      fighter.vx = 0;
      fighter.vy = 0;
      fighter.laughTimer = Math.max(0, fighter.laughTimer - delta);
      fighter.laughTick -= delta;
      if (fighter.laughTick <= 0) {
        fighter.laughTick += 2;
        fighter.hp = Math.max(0, fighter.hp - 75);
        addFloatingText(fighter.x, fighter.y - 60, "-75 笑到尴尬", "#ffe066", 16, 0.8);
        if (fighter.hp <= 0) {
          checkVictory();
        }
      }
      return;
    }

    if (fighter.dogBiteTimer > 0) {
      fighter.vx = 0;
      fighter.vy = 0;
      fighter.dogBiteTimer = Math.max(0, fighter.dogBiteTimer - delta);
      fighter.dogBiteTick -= delta;
      if (fighter.dogBiteTick <= 0) {
        fighter.dogBiteTick += 1;
        fighter.hp = Math.max(0, fighter.hp - 50);
        addFloatingText(fighter.x, fighter.y - 60, "-50 撕咬", "#f0e6c8", 16, 0.8);
        if (fighter.hp <= 0) {
          checkVictory();
        }
      }
      return;
    }

    if (fighter.spearReturnTimer > 0) {
      fighter.spearReturnTimer = Math.max(0, fighter.spearReturnTimer - delta);
      if (fighter.spearReturnTimer <= 0) {
        fighter.spearOut = false;
        addFloatingText(fighter.x, fighter.y - 84, "长枪回归", fighter.char.light, 16, 1.0);
      }
    }

    if (fighter.freezeTimer <= 0) {
      fighter.skillCooldown = Math.max(0, fighter.skillCooldown - delta);
      fighter.passiveCooldown = Math.max(0, fighter.passiveCooldown - delta);
      fighter.friesCooldown = Math.max(0, fighter.friesCooldown - delta);
    }

    if (fighter.char.id === "rengzi") {
      if (fighter.jumpRope > 0) {
        fighter.jumpRope = Math.max(0, fighter.jumpRope - delta);
        if (fighter.jumpRope <= 0) {
          addFloatingText(fighter.x, fighter.y - 66, "跳绳结束", "#d9caff", 16, 0.9);
        }
      }
      if (fighter.freezeTimer <= 0) {
        fighter.jumpRopeCooldown = Math.max(0, fighter.jumpRopeCooldown - delta);
      }
    }

    if (fighter.char.id === "chougei") {
      if (fighter.smokeTimer > 0) {
        fighter.smokeTimer = Math.max(0, fighter.smokeTimer - delta);
        fighter.smokeSpawnCooldown -= delta;
        if (fighter.smokeSpawnCooldown <= 0) {
          fighter.smokeSpawnCooldown = 3.5;
          game.smokePools.push({
            x: fighter.x,
            y: fighter.y,
            radius: 92,
            life: 3.5,
            maxLife: 3.5,
            owner: fighter,
            hitCooldowns: {}
          });
        }
        if (fighter.smokeTimer <= 0) {
          fighter.smokeCooldown = 25;
          addFloatingText(fighter.x, fighter.y - 66, "毒烟散去", "#b9fff3", 16, 0.9);
        }
      } else if (fighter.smokeCooldown <= 0
        && fighter.passiveSealTimer <= 0
        && fighter.stunTimer <= 0
        && fighter.hp > 0) {
        fighter.smokeTimer = 9;
        fighter.smokeSpawnCooldown = 0;
        addFloatingText(fighter.x, fighter.y - 72, "毒气烟雾 · 沿路释放", fighter.char.light, 22, 1.1);
        addShockwave(fighter.x, fighter.y, fighter.char.color, 86, 2);
      }
      if (fighter.smokeTimer <= 0 && fighter.freezeTimer <= 0) {
        fighter.smokeCooldown = Math.max(0, fighter.smokeCooldown - delta);
      }
    }

    if (fighter.char.id === "laojiang" && fighter.hp > 0) {
      fighter.goldCouponCooldown = Math.max(0, (fighter.goldCouponCooldown || 0) - delta);
      if (fighter.hp < 500
        && fighter.goldCouponCooldown <= 0
        && fighter.passiveSealTimer <= 0) {
        fighter.goldCouponCooldown = 60;
        const coupon = Math.max(1, Math.round(fighter.hp * 0.2));
        fighter.hp = Math.max(1, fighter.hp - coupon);
        for (let index = 0; index < 3; index += 1) {
          placeSoldier(fighter, true);
        }
        for (const soldier of game.soldiers) {
          if (soldier.owner === fighter && soldier.hp > 0) {
            soldier.hp = soldier.maxHp;
          }
        }
        addFloatingText(fighter.x, fighter.y - 104, `金圆券大放送！-${coupon} 生命`, "#ffe39a", 24, 1.4);
        addShockwave(fighter.x, fighter.y, "#ffd166", 130, 3);
      }
    }

    if (fighter.poison) {
      fighter.poison.tickTimer -= delta;
      if (fighter.poison.tickTimer <= 0 && fighter.poison.ticksLeft > 0) {
        fighter.poison.tickTimer += fighter.poison.tickInterval || 2.5;
        fighter.poison.ticksLeft -= 1;
        dealSkillDamage(fighter, 25, {
          kind: "periodic",
          source: fighter.poison.source,
          skill: "米面·中毒",
          fromActive: false
        });
      }
      if (fighter.poison.ticksLeft <= 0) {
        fighter.poison = null;
      }
    }

    if (fighter.bleedTimer > 0) {
      fighter.bleedTimer = Math.max(0, fighter.bleedTimer - delta);
      fighter.bleedTick -= delta;
      if (fighter.bleedTick <= 0) {
        fighter.bleedTick += 1;
        fighter.hp = Math.max(0, fighter.hp - 5);
        addFloatingText(fighter.x, fighter.y - 64, "-5 流血", "#ff9c9c", 15, 0.7);
        checkVictory();
      }
    }

    if (fighter.burnTimer > 0) {
      fighter.burnTimer = Math.max(0, fighter.burnTimer - delta);
      fighter.burnTick -= delta;
      if (fighter.burnTick <= 0) {
        fighter.burnTick += 2;
        fighter.hp = Math.max(0, fighter.hp - 25);
        addFloatingText(fighter.x, fighter.y - 64, "-25 灼烧", "#ff9c5a", 15, 0.7);
        checkVictory();
      }
    }

    if (game.over || fighter.hp <= 0) {
      return;
    }

    if (fighter.stunTimer > 0) {
      fighter.vx = 0;
      fighter.vy = 0;
      return;
    }

    if (fighter.sniperLockTimer > 0) {
      fighter.sniperLockTimer = Math.max(0, fighter.sniperLockTimer - delta);
      fighter.vx = 0;
      fighter.vy = 0;
      const sniperTarget = fighter.sniperTarget && fighter.sniperTarget.hp > 0
        ? fighter.sniperTarget
        : primaryTargetFor(fighter);
      if (sniperTarget) {
        fighter.facing = Math.atan2(sniperTarget.y - fighter.y, sniperTarget.x - fighter.x);
      }
      if (fighter.sniperLockTimer <= 0) {
        if (sniperTarget) {
          fireProjectileAt(fighter, "sniper", sniperTarget, {
            damage: 400,
            radius: 6,
            speed: 1200,
            life: 2.5,
            fromActive: false,
            skill: "大狙"
          });
          addFloatingText(fighter.x, fighter.y - 92, "大狙发射！", "#fff1bd", 20, 1.1);
          addSparks(fighter.x, fighter.y, "#fff1bd", 8, 180);
        }
        fighter.sniperTarget = null;
      }
      return;
    }

    if (fighter.whip) {
      updateDingdingWhip(fighter, delta);
      return;
    }

    if (fighter.dash) {
      const previousX = fighter.x;
      const previousY = fighter.y;
      updateDash(fighter, delta);
      fighter.trail.push({ x: previousX, y: previousY });
      if (fighter.trail.length > 8) {
        fighter.trail.shift();
      }
      return;
    }

    if (fighter.squat) {
      fighter.healTimer -= delta;
      if (fighter.healTimer <= 0) {
        const healed = Math.min(75, fighter.maxHp - fighter.hp);
        if (healed > 0) {
          fighter.hp += healed;
          addFloatingText(fighter.x, fighter.y - 58, `+${healed}`, "#9affb9", 18, 0.9, "heal");
          addSparks(fighter.x, fighter.y, "#7ef0a4", 4, 70);
        }
        fighter.healTimer += 3.5;
      }

      fighter.urineTimer -= delta;
      if (fighter.urineTimer <= 0) {
        const target = primaryTargetFor(fighter);
        if (target) {
          fireProjectileAt(fighter, "urine", target, {
            damage: 100,
            radius: 12,
            fromActive: false,
            skill: "开大·尿滴"
          });
          addFloatingText(fighter.x, fighter.y - 62, "💧", "#d8ff8f", 22, 0.9);
        }
        fighter.urineTimer += 3.5;
      }
      return;
    }

    if (fighter.zcFlungTimer > 0) {
      fighter.zcFlungTimer = Math.max(0, fighter.zcFlungTimer - delta);
      const progress = 1 - fighter.zcFlungTimer / 5;
      const speed = Math.max(300, 780 - (780 - 300) * progress);
      fighter.zcFlungSpeed = speed;
      fighter.vx = Math.cos(fighter.zcFlungAngle) * speed;
      fighter.vy = Math.sin(fighter.zcFlungAngle) * speed;
      fighter.x += fighter.vx * delta;
      fighter.y += fighter.vy * delta;
      fighter.facing = fighter.zcFlungAngle;

      let bounced = false;
      const fLeft = FIELD.left + fighter.r;
      const fRight = FIELD.right - fighter.r;
      const fTop = FIELD.top + fighter.r;
      const fBottom = FIELD.bottom - fighter.r;
      if (fighter.x < fLeft) {
        fighter.x = fLeft;
        fighter.zcFlungAngle = Math.PI - fighter.zcFlungAngle;
        bounced = true;
      } else if (fighter.x > fRight) {
        fighter.x = fRight;
        fighter.zcFlungAngle = Math.PI - fighter.zcFlungAngle;
        bounced = true;
      }
      if (fighter.y < fTop) {
        fighter.y = fTop;
        fighter.zcFlungAngle = -fighter.zcFlungAngle;
        bounced = true;
      } else if (fighter.y > fBottom) {
        fighter.y = fBottom;
        fighter.zcFlungAngle = -fighter.zcFlungAngle;
        bounced = true;
      }
      if (bounced) {
        const wallDamage = fighter.zcFlungWallDamage || 50;
        fighter.hp = Math.max(0, fighter.hp - wallDamage);
        addFloatingText(fighter.x, fighter.y - 60, `-${wallDamage} 撞墙`, "#ff9c9c", 17, 0.9);
        addSparks(fighter.x, fighter.y, fighter.char.color, 8, 150);
        checkVictory();
      }
      fighter.trail.push({ x: fighter.x, y: fighter.y });
      if (fighter.trail.length > 8) {
        fighter.trail.shift();
      }
      return;
    }

    if (fighter.knockbackTimer > 0) {
      fighter.knockbackTimer = Math.max(0, fighter.knockbackTimer - delta);
      fighter.x += fighter.knockbackVx * delta;
      fighter.y += fighter.knockbackVy * delta;
      fighter.vx = fighter.knockbackVx;
      fighter.vy = fighter.knockbackVy;
      fighter.facing = Math.atan2(fighter.knockbackVy, fighter.knockbackVx);
      const kbLeft = FIELD.left + fighter.r;
      const kbRight = FIELD.right - fighter.r;
      const kbTop = FIELD.top + fighter.r;
      const kbBottom = FIELD.bottom - fighter.r;
      if (fighter.x < kbLeft || fighter.x > kbRight || fighter.y < kbTop || fighter.y > kbBottom) {
        fighter.x = clamp(fighter.x, kbLeft, kbRight);
        fighter.y = clamp(fighter.y, kbTop, kbBottom);
        fighter.knockbackTimer = 0;
      }
      if (fighter.knockbackTimer <= 0) {
        fighter.vx = fighter.baseVx;
        fighter.vy = fighter.baseVy;
      }
      fighter.trail.push({ x: fighter.x, y: fighter.y });
      if (fighter.trail.length > 8) {
        fighter.trail.shift();
      }
      return;
    }

    let movementFactor = fighter.slowTimer > 0 ? fighter.slowFactor : 1;
    movementFactor *= fighterStraitSlowFactor(fighter);
    if (fighter.jumpRope > 0) {
      movementFactor *= 1.7;
    }

    fighter.x += fighter.vx * delta * movementFactor * (fighter.speedMul || 1) * FIGHTER_MOVE_SCALE;
    fighter.y += fighter.vy * delta * movementFactor * (fighter.speedMul || 1) * FIGHTER_MOVE_SCALE;
    if (Math.abs(fighter.vx) + Math.abs(fighter.vy) > 1) {
      fighter.facing = Math.atan2(fighter.vy, fighter.vx);
    }
    fighter.trail.push({ x: fighter.x, y: fighter.y });
    if (fighter.trail.length > 8) {
      fighter.trail.shift();
    }
    bounceFighterOffWalls(fighter);
    enforceFighterSpeed(fighter);
  }

  function updateSoldiers(delta) {
    for (const soldier of game.soldiers) {
      if (soldier.hp <= 0 || !soldier.owner || soldier.owner.hp <= 0) {
        continue;
      }
      if (soldier.kind === "follower") {
        const orbit = soldier.radius || 54;
        const targetX = clamp(soldier.owner.x + Math.cos(soldier.angle || 0) * orbit, FIELD.left + 24, FIELD.right - 24);
        const targetY = clamp(soldier.owner.y + Math.sin(soldier.angle || 0) * orbit, FIELD.top + 24, FIELD.bottom - 24);
        soldier.x += (targetX - soldier.x) * Math.min(1, delta * 8);
        soldier.y += (targetY - soldier.y) * Math.min(1, delta * 8);
      }
      soldier.fireTimer -= delta;
      if (soldier.fireTimer > 0) {
        continue;
      }
      soldier.fireTimer = 5;
      const target = enemyOf(soldier.owner);
      if (!target || target.hp <= 0) {
        continue;
      }
      fireProjectileAt(soldier.owner, "soldierBullet", target, {
        originX: soldier.x,
        originY: soldier.y,
        offset: 24,
        damage: 40,
        radius: 7,
        fromActive: true,
        skill: "反攻大陆",
        activeId: soldier.activeId || "laojiang",
        sourceSoldier: soldier
      });
      addFloatingText(soldier.x, soldier.y - 34, "🥶 射击", "#c4e8ff", 15, 0.8);
    }
    game.soldiers = game.soldiers.filter((soldier) => soldier.hp > 0);
  }

  function bounceFootballOffWalls(football) {
    if (football.x < FIELD.left + football.r) {
      football.x = FIELD.left + football.r;
      football.dirX = Math.abs(football.dirX);
    } else if (football.x > FIELD.right - football.r) {
      football.x = FIELD.right - football.r;
      football.dirX = -Math.abs(football.dirX);
    }
    if (football.y < FIELD.top + football.r) {
      football.y = FIELD.top + football.r;
      football.dirY = Math.abs(football.dirY);
    } else if (football.y > FIELD.bottom - football.r) {
      football.y = FIELD.bottom - football.r;
      football.dirY = -Math.abs(football.dirY);
    }
  }

  function updateFootballs(delta) {
    for (const football of game.footballs) {
      football.hitCooldown = Math.max(0, football.hitCooldown - delta);
      football.ownerHitCooldown = Math.max(0, (football.ownerHitCooldown || 0) - delta);
      if (football.speed <= 0) {
        continue;
      }

      football.moveTimer = Math.max(0, (football.moveTimer || 0) - delta);
      if (football.moveTimer <= 0) {
        football.speed = 0;
        continue;
      }
      football.speed = FOOTBALL_KICK_SPEED * (football.moveTimer / FOOTBALL_MOVE_TIME);
      football.x += football.dirX * football.speed * delta;
      football.y += football.dirY * football.speed * delta;
      bounceFootballOffWalls(football);

      const owner = football.owner;
      if (owner
        && owner.hp > 0
        && football.ownerHitCooldown <= 0
        && Math.hypot(football.x - owner.x, football.y - owner.y) < football.r + owner.r + 4) {
        const contactX = football.x - owner.x;
        const contactY = football.y - owner.y;
        const contactLength = Math.hypot(contactX, contactY);
        const angle = contactLength > 0.001
          ? Math.atan2(contactY, contactX)
          : Math.atan2(football.dirY, football.dirX);
        football.dirX = Math.cos(angle);
        football.dirY = Math.sin(angle);
        football.x = clamp(
          owner.x + football.dirX * (owner.r + football.r + 8),
          FIELD.left + football.r,
          FIELD.right - football.r
        );
        football.y = clamp(
          owner.y + football.dirY * (owner.r + football.r + 8),
          FIELD.top + football.r,
          FIELD.bottom - football.r
        );
        football.speed = FOOTBALL_KICK_SPEED;
        football.moveTimer = FOOTBALL_MOVE_TIME;
        football.ownerHitCooldown = 0.35;
        addFloatingText(owner.x, owner.y - 76, "再踢一脚！", "#e7d6ff", 20, 1.0);
        addShockwave(owner.x, owner.y, owner.char.color, 62, 2);
        continue;
      }

      if (football.hitCooldown > 0) {
        continue;
      }

      const targets = game.friendlyFire
        ? game.fighters.filter((fighter) => fighter !== football.owner && fighter.hp > 0)
        : enemyTargetsFor(football.owner);
      for (const target of targets) {
        if (!target || target.hp <= 0) {
          continue;
        }
        const distance = Math.hypot(football.x - target.x, football.y - target.y);
        if (distance > football.r + target.r + 4) {
          continue;
        }
        if (target.char) {
          dealSkillDamage(target, 100, {
            kind: "projectile",
            source: football.owner,
            skill: "足球",
            fromActive: true,
            activeId: football.activeId || "dagou"
          });
        } else {
          damageSoldier(target, 100, {
            kind: "projectile",
            source: football.owner,
            skill: "足球",
            fromActive: true,
            activeId: football.activeId || "dagou"
          });
        }
        football.hitCooldown = 0.45;
        const awayAngle = Math.atan2(football.y - target.y, football.x - target.x);
        football.dirX = Math.cos(awayAngle);
        football.dirY = Math.sin(awayAngle);
        addShockwave(target.x, target.y, "#ffffff", 58, 1.5);
        break;
      }
    }
  }

  function resolveFighterCollision(first, second) {
    if (first.dash
      || second.dash
      || first.whip
      || second.whip
      || first.squat
      || second.squat
      || first.stunTimer > 0
      || second.stunTimer > 0) {
      return;
    }

    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const minDistance = first.r + second.r;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared >= minDistance * minDistance) {
      return;
    }

    const distance = Math.sqrt(distanceSquared) || 0.001;
    const nx = dx / distance;
    const ny = dy / distance;
    const overlap = minDistance - distance;
    first.x -= nx * overlap * 0.5;
    first.y -= ny * overlap * 0.5;
    second.x += nx * overlap * 0.5;
    second.y += ny * overlap * 0.5;

    const relativeVelocity = (second.vx - first.vx) * nx + (second.vy - first.vy) * ny;
    if (relativeVelocity < 0) {
      const impulse = -(1 + 0.96) * relativeVelocity * 0.5;
      first.vx -= impulse * nx;
      first.vy -= impulse * ny;
      second.vx += impulse * nx;
      second.vy += impulse * ny;
      first.hitFlash = Math.max(first.hitFlash, 0.35);
      second.hitFlash = Math.max(second.hitFlash, 0.35);
      const hitX = (first.x + second.x) * 0.5;
      const hitY = (first.y + second.y) * 0.5;
      addSparks(hitX, hitY, "#ffffff", 8, 170);
      addShockwave(hitX, hitY, "#dff7ff", 50, 1.5);

      if (first.char.id === "rengzi" && (!isFriendlyPair(first, second) || game.friendlyFire)) {
        triggerRengziJumpRope(first);
      }
      if (second.char.id === "rengzi" && (!isFriendlyPair(first, second) || game.friendlyFire)) {
        triggerRengziJumpRope(second);
      }

      if (first.char.id === "dingding" && !first.dingdingTriggered
        && (!isFriendlyPair(first, second) || game.friendlyFire)) {
        if (Math.random() < 0.15) {
          startDingdingWhip(first);
        } else {
          addFloatingText(first.x, first.y - 76, "甲沟炎忍住了", "#ffb347", 17, 0.9);
        }
      }
      if (second.char.id === "dingding" && !second.dingdingTriggered
        && (!isFriendlyPair(first, second) || game.friendlyFire)) {
        if (Math.random() < 0.15) {
          startDingdingWhip(second);
        } else {
          addFloatingText(second.x, second.y - 76, "甲沟炎忍住了", "#ffb347", 17, 0.9);
        }
      }

      const thief = first.char.id === "lutou" ? first : second.char.id === "lutou" ? second : null;
      const victim = thief === first ? second : first;
      if (thief && victim && thief.passiveCooldown <= 0
        && (!isFriendlyPair(thief, victim) || game.friendlyFire)
        && Math.random() < 0.3) {
        stealLutouSkill(thief, victim);
      }
    }

    bounceFighterOffWalls(first);
    bounceFighterOffWalls(second);
    enforceFighterSpeed(first);
    enforceFighterSpeed(second);
  }

  function updateEffects(delta) {
    for (const particle of game.particles) {
      particle.life -= delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vx *= 1 - 2.4 * delta;
      particle.vy *= 1 - 2.4 * delta;
    }
    game.particles = game.particles.filter((particle) => particle.life > 0);

    for (const shockwave of game.shockwaves) {
      shockwave.life -= delta;
      const progress = 1 - shockwave.life / shockwave.maxLife;
      shockwave.radius = 8 + (shockwave.maxRadius - 8) * progress;
    }
    game.shockwaves = game.shockwaves.filter((shockwave) => shockwave.life > 0);

    for (const text of game.floatingTexts) {
      text.life -= delta;
      text.x += text.vx * delta;
      text.y += text.vy * delta;
      text.vy *= 1 - 1.6 * delta;
    }
    game.floatingTexts = game.floatingTexts.filter((text) => text.life > 0);

    for (const banner of game.banners) {
      banner.life -= delta;
    }
    game.banners = game.banners.filter((banner) => banner.life > 0);
  }

  function updateAutoCast() {
    if (!game.autoCast) {
      return;
    }

    for (const fighter of game.fighters) {
      if (!canCastSkill(fighter)) {
        continue;
      }
      if (fighter.skillCooldown <= 0) {
        castSkill(fighter);
      }
    }
  }

  function checkPlaygroundSweep(delta) {
    if (!game.started || game.map.id !== "playground" || game.over) {
      return;
    }
    game.playgroundSweepCooldown = Math.max(0, game.playgroundSweepCooldown - delta);
    const dingding = game.fighters.find((fighter) => fighter.char.id === "dingding" && fighter.hp > 0);
    const jige = game.fighters.find((fighter) => fighter.char.id === "jige" && fighter.hp > 0);
    if (!dingding || !jige) {
      return;
    }
    const distance = Math.hypot(dingding.x - jige.x, dingding.y - jige.y);
    if (distance > 220) {
      game.playgroundSweepArmed = true;
    }
    if (!game.playgroundSweepArmed || game.playgroundSweepCooldown > 0 || distance > 152) {
      return;
    }
    game.playgroundSweepArmed = false;
    if (Math.random() < 0.3) {
      game.playgroundSweepCooldown = 30;
      dealSkillDamage(jige, 150, {
        kind: "passive",
        source: dingding,
        skill: "操场·扫堂腿",
        fromActive: false,
        deferVictory: true
      });
      applyStun(jige, 6, false, dingding);
      addSkillBanner("扫堂腿", dingding.char.color, dingding.player);
      addFloatingText(jige.x, jige.y - 82, "操场彩蛋 · 扫堂腿！", "#ffcf7d", 20, 1.2);
      addFloatingText(dingding.x, dingding.y + 34, "🦶", "#ffe39a", 24, 1.1);
      checkVictory();
    } else {
      addFloatingText(dingding.x, dingding.y - 72, "扫堂腿没踢中", "#ffcf7d", 16, 0.9);
    }
  }

  function checkMapEasterEggs(delta) {
    checkPlaygroundSweep(delta);
    if (game.map.id !== "cafeteria" || game.over || !game.started) {
      return;
    }
    // 只有肖头在食堂获得临时技能「番茄酱薯条」
    const xiaotou = game.fighters.find((fighter) => fighter.char.id === "xiaotou" && fighter.hp > 0);
    if (!xiaotou || xiaotou.stunTimer > 0 || xiaotou.freezeTimer > 0) {
      return;
    }
    if (xiaotou.friesCooldown > 0) {
      return;
    }
    if (castFries(xiaotou)) {
      xiaotou.friesCooldown = 25;
      addFloatingText(xiaotou.x, xiaotou.y - 92, "食堂彩蛋 · 番茄酱薯条！", "#ffe39a", 18, 1.1);
    }
  }

  function updateResult(delta) {
    if (!game.over || game.resultShown) {
      return;
    }
    game.resultTimer -= delta;
    if (game.resultTimer <= 0) {
      showBattleResult();
    }
  }

  function finishBattleByTimeLimit() {
    if (game.over) {
      return;
    }
    game.over = true;
    game.timeLimitReached = true;
    const redHp = teamFighters("red").reduce((sum, fighter) => sum + Math.max(0, fighter.hp), 0);
    const blueHp = teamFighters("blue").reduce((sum, fighter) => sum + Math.max(0, fighter.hp), 0);
    if (redHp === blueHp) {
      game.winnerTeam = null;
      game.winner = null;
    } else {
      game.winnerTeam = redHp > blueHp ? "red" : "blue";
      game.winner = livingTeamFighters(game.winnerTeam).sort((a, b) => b.hp - a.hp)[0] || null;
    }
    game.resultTimer = 1.3;
    game.resultShown = false;
    addSkillBanner("时间到", "#ffd166", 0);
    addFloatingText(
      WORLD.width / 2,
      WORLD.height / 2 - 80,
      `${battleTimeLimit()}秒时间到 · 红队 ${Math.ceil(redHp)} / 蓝队 ${Math.ceil(blueHp)}`,
      "#ffe7a1",
      22,
      1.4
    );
    updateStatus();
    updateBattleHud();
    settleBet();
    if (!(game.mode === "boss" && game.winnerTeam === "red")) {
      playBattleEndCue();
    }
    onMatchFinished();
  }

  function startDormCorpseEvent(participants) {
    if (!participants || participants.length < 2) {
      return;
    }
    game.dormCorpse = { active: true, participants, finished: [] };
    addSkillBanner("死尸大赛", "#c9ffe0", 1);
    for (const fighter of participants) {
      fighter.dormCorpseTimer = randomBetween(1, 10);
      fighter.dormCorpseHealTimer = 2;
      fighter.dormCorpseResumed = false;
      fighter.dormCorpseCooldown = 70;
      fighter.vx = 0;
      fighter.vy = 0;
      addFloatingText(fighter.x, fighter.y - 92, "死尸大赛！", "#c9ffe0", 17, 1.2);
    }
  }

  function updateDormMechanics(delta) {
    if (!game.map || game.map.id !== "dorm") {
      return;
    }
    for (const fighter of game.fighters) {
      if (fighter.hp <= 0) {
        continue;
      }
      if (fighter.char.id === "lutou") {
        if (fighter.dormWatchTimer > 0) {
          fighter.dormWatchTimer = Math.max(0, fighter.dormWatchTimer - delta);
          fighter.vx = 0;
          fighter.vy = 0;
          fighter.dormWatchHealTimer -= delta;
          if (fighter.dormWatchHealTimer <= 0) {
            fighter.dormWatchHealTimer += 1;
            const healed = Math.min(25, fighter.maxHp - fighter.hp);
            fighter.hp += healed;
            addFloatingText(fighter.x, fighter.y - 72, `+${healed} 五块二`, "#ffe6a7", 15, 0.8);
          }
          if (fighter.dormWatchTimer <= 0) {
            addFloatingText(fighter.x, fighter.y - 92, "看完了", "#ffe6a7", 16, 1.0);
          }
        } else {
          if (fighter.dormWatchCooldown > 0) {
            fighter.dormWatchCooldown = Math.max(0, fighter.dormWatchCooldown - delta);
          }
          if (fighter.dormWatchCooldown <= 0
            && fighter.stunTimer <= 0
            && !fighter.dash
            && !fighter.whip
            && fighter.laughTimer <= 0
            && fighter.dogBiteTimer <= 0) {
            fighter.dormWatchTimer = 4;
            fighter.dormWatchHealTimer = 1;
            fighter.dormWatchCooldown = 30;
            fighter.vx = 0;
            fighter.vy = 0;
            addFloatingText(fighter.x, fighter.y - 92, "五块二…", "#ffe6a7", 18, 1.2);
            addShockwave(fighter.x, fighter.y, "#ffd9a8", 50, 1.5);
          }
        }
      }
    }

    const watching = game.fighters.filter((fighter) => (
      fighter.char.id === "lutou" && fighter.hp > 0 && fighter.dormWatchTimer > 0
    ));
    for (const fighter of game.fighters) {
      if (fighter.char.id !== "laojiang" || fighter.hp <= 0) {
        continue;
      }
      const near = watching.find((watcher) => Math.hypot(watcher.x - fighter.x, watcher.y - fighter.y) <= 160);
      if (near) {
        fighter.vx = 0;
        fighter.vy = 0;
        if (!fighter.dormWatchCompanion) {
          fighter.dormWatchCompanion = true;
          addFloatingText(fighter.x, fighter.y - 96, "鹿头我看看你手表的五块二！", "#ffe6a7", 16, 1.4);
        }
      } else {
        fighter.dormWatchCompanion = false;
      }
    }

    const candidates = game.fighters.filter((fighter) => DORM_CORPSE_IDS.has(fighter.char.id));
    const active = game.dormCorpse;
    if (!active || !active.active) {
      const ready = candidates.filter((fighter) => fighter.hp > 0 && fighter.dormCorpseCooldown <= 0);
      if (ready.length >= 2) {
        startDormCorpseEvent(candidates.filter((fighter) => fighter.hp > 0));
        return;
      }
      for (const fighter of candidates) {
        if (fighter.hp > 0) {
          fighter.dormCorpseCooldown = Math.max(0, fighter.dormCorpseCooldown - delta);
        }
      }
      return;
    }

    for (const fighter of active.participants) {
      if (!fighter) {
        continue;
      }
      if (fighter.hp <= 0) {
        if (!fighter.dormCorpseResumed) {
          fighter.dormCorpseResumed = true;
          active.finished.push(fighter);
        }
        continue;
      }
      if (fighter.dormCorpseTimer > 0) {
        fighter.dormCorpseTimer = Math.max(0, fighter.dormCorpseTimer - delta);
        fighter.vx = 0;
        fighter.vy = 0;
        fighter.dormCorpseHealTimer -= delta;
        if (fighter.dormCorpseHealTimer <= 0) {
          fighter.dormCorpseHealTimer += 2;
          const healed = Math.min(50, fighter.maxHp - fighter.hp);
          fighter.hp += healed;
          addFloatingText(fighter.x, fighter.y - 72, `+${healed} 死尸大赛`, "#c9ffe0", 15, 0.8);
        }
        if (fighter.dormCorpseTimer <= 0 && !fighter.dormCorpseResumed) {
          fighter.dormCorpseResumed = true;
          active.finished.push(fighter);
        }
      }
    }

    if (active.finished.length >= active.participants.length) {
      const last = active.finished[active.finished.length - 1];
      for (const fighter of active.participants) {
        if (!fighter) {
          continue;
        }
        if (fighter === last) {
          addFloatingText(fighter.x, fighter.y - 100, "我去56了！", "#ffffff", 21, 1.5);
        } else {
          addFloatingText(fighter.x, fighter.y - 96, "哈哈哈哈哈！", "#ffe066", 18, 1.2);
        }
        fighter.skillCooldown = Math.max(0, fighter.skillCooldown - 2);
        fighter.dormCorpseCooldown = 70;
      }
      playLaughSound();
      active.active = false;
      game.dormCorpse = null;
    }
  }

  function updateSpecialCharacters(delta) {
    for (const fighter of game.fighters) {
      if (!fighter) {
        continue;
      }
      if (fighter.hp <= 0 && !(fighter.char.id === "manba" && fighter.revivePending)) {
        continue;
      }
      if (fighter.char.id === "boss_jiang" && game.mode === "boss") {
        continue;
      }
      if (fighter.char.id === "rengzi" && fighter.jumpRope <= 0 && fighter.jumpRopeCooldown <= 0) {
        triggerRengziJumpRope(fighter);
      }

      if (fighter.char.id === "xiaohai") {
        fighter.weaponCooldown -= delta;
        if (fighter.weaponCooldown <= 0) {
          const target = primaryTargetFor(fighter);
          if (target) {
            const stage = Math.min(3, fighter.weaponStage);
            fighter.weaponCooldown = [10, 15, 20][stage - 1];
            if (stage === 1) {
              fireProjectileAt(fighter, "orb", target, {
                damage: 100,
                radius: 8,
                fromActive: false,
                skill: "手枪"
              });
            } else if (stage === 2) {
              for (let i = 0; i < 3; i += 1) {
                scheduleAction(i * 0.65, () => {
                  if (fighter.hp <= 0) return;
                  const current = primaryTargetFor(fighter);
                  if (current) {
                    fireProjectileAt(fighter, "orb", current, {
                      damage: 75,
                      radius: 7,
                      fromActive: false,
                      skill: "AK"
                    });
                  }
                });
              }
            } else {
              if (!fighter.dash && !fighter.whip && fighter.stunTimer <= 0 && fighter.sniperLockTimer <= 0) {
                fighter.sniperLockTimer = 2;
                fighter.sniperTarget = target;
                fighter.vx = 0;
                fighter.vy = 0;
                fighter.facing = Math.atan2(target.y - fighter.y, target.x - fighter.x);
                addFloatingText(fighter.x, fighter.y - 92, "大狙锁定！", "#fff1bd", 22, 1.2);
                addSkillBanner("大狙锁定", fighter.char.color, fighter.player);
              } else {
                fighter.weaponCooldown = 1;
              }
            }
          } else {
            fighter.weaponCooldown = 2;
          }
        }
      }

      if (fighter.char.id === "zhubi") {
        fighter.zhubiReflectCooldown = Math.max(0, (fighter.zhubiReflectCooldown || 0) - delta);
        if (fighter.zhubiLinChongTimer > 0) {
          fighter.zhubiLinChongTimer = Math.max(0, fighter.zhubiLinChongTimer - delta);
          fighter.zhubiLinChongPulse = (fighter.zhubiLinChongPulse || 0) - delta;
          if (fighter.zhubiLinChongPulse <= 0
            && !fighter.dash
            && !fighter.whip
            && fighter.stunTimer <= 0
            && fighter.hp > 0) {
            fighter.zhubiLinChongPulse = 2;
            if (primaryTargetFor(fighter) || enemyOf(fighter)) {
              startMeleeSkill(fighter, {
                skill: "林冲·长矛横斩",
                lockDuration: 0.5,
                dashDuration: 0.35,
                cycles: 1,
                damage: 60,
                fromActive: false,
                activeId: "zhubi"
              });
            }
          }
          if (fighter.zhubiLinChongTimer <= 0) {
            addFloatingText(fighter.x, fighter.y - 90, "林冲状态结束", "#fff3c3", 16, 1.0);
          }
        }
      }

      if (fighter.char.id === "shaoye") {
        fighter.danceCooldown = Math.max(0, (fighter.danceCooldown || 0) - delta);
        if (fighter.danceTimer > 0) {
          fighter.danceTimer = Math.max(0, fighter.danceTimer - delta);
          fighter.vx = 0;
          fighter.vy = 0;
          for (const enemy of enemyTargetsFor(fighter)) {
            if (enemy.laughTimer <= 0 && Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y) <= 240) {
              startLaugh(enemy, 8, fighter);
            }
          }
          if (fighter.danceTimer <= 0) {
            for (const enemy of enemyTargetsFor(fighter)) {
              if (enemy.laughSource === fighter && enemy.laughTimer > 0) {
                enemy.laughTimer = 0;
                enemy.laughTick = 0;
                enemy.laughSource = null;
                addFloatingText(enemy.x, enemy.y - 70, "笑完了", "#eeddff", 15, 0.9);
              }
            }
            addFloatingText(fighter.x, fighter.y - 80, "跳完了", "#eeddff", 16, 1.0);
          }
        } else if (fighter.danceCooldown <= 0 && fighter.stunTimer <= 0 && fighter.hp > 0) {
          fighter.danceTimer = 8;
          fighter.danceCooldown = 35;
          addFloatingText(fighter.x, fighter.y - 92, "跳街舞！", "#eeddff", 22, 1.3);
          addShockwave(fighter.x, fighter.y, "#c39bff", 100, 2.5);
          for (const enemy of enemyTargetsFor(fighter)) {
            if (Math.hypot(enemy.x - fighter.x, enemy.y - fighter.y) <= 240) {
              startLaugh(enemy, 8, fighter);
            }
          }
        }
      }

      if (fighter.char.id === "jizhang" && !fighter.kfcTriggered && fighter.hp < 300 && fighter.hp > 0) {
        startKfcField(fighter);
      }

      if (fighter.char.id === "jizhang" && fighter.kfcTriggered && fighter.hp > 0) {
        fighter.kfcChickenTimer = (fighter.kfcChickenTimer === undefined ? 0 : fighter.kfcChickenTimer) - delta;
        if (fighter.kfcChickenTimer <= 0) {
          fighter.kfcChickenTimer = 2.0;
          game.chickens.push({
            x: randomBetween(FIELD.left + 40, FIELD.right - 40),
            y: FIELD.top - 24,
            vy: 180,
            dead: false
          });
        }
      }

      if (fighter.char.id === "shitou") {
        fighter.dogCooldown = Math.max(0, (fighter.dogCooldown || 0) - delta);
        if (fighter.dogCooldown <= 0 && !game.dogs.some((dog) => dog.owner === fighter)) {
          fighter.dogCooldown = 35;
          game.dogs.push({
            owner: fighter,
            x: clamp(fighter.x + 46, FIELD.left + 20, FIELD.right - 20),
            y: clamp(fighter.y, FIELD.top + 20, FIELD.bottom - 20),
            buffer: 5,
            wanderAngle: randomBetween(0, TAU),
            state: "wander",
            biteTimer: 0
          });
          addFloatingText(fighter.x, fighter.y - 92, "偶买噶出动🐶", "#f0e6c8", 20, 1.2);
        }
      }

      if (fighter.char.id === "chushi") {
        fighter.chushiPassiveTimer = (fighter.chushiPassiveTimer === undefined ? 30 : fighter.chushiPassiveTimer) - delta;
        if (fighter.chushiPassiveTimer <= 0 && fighter.hp > 0) {
          fighter.chushiPassiveTimer = 30;
          const stale = game.projectiles.filter((projectile) => (
            !projectile.dead && projectile.owner !== fighter && projectile.age >= 4
          ));
          if (stale.length > 0) {
            let heal = 0;
            for (const projectile of stale) {
              projectile.dead = true;
              heal += 100;
            }
            fighter.hp = Math.min(fighter.maxHp, fighter.hp + heal);
            addFloatingText(fighter.x, fighter.y - 98, `这也不能浪费！+${heal}`, "#d6ffe4", 20, 1.3);
            addShockwave(fighter.x, fighter.y, "#7fdca4", 100, 2);
          } else if (Math.random() < 0.5) {
            fighter.hp = Math.min(fighter.maxHp, fighter.hp + 150);
            addFloatingText(fighter.x, fighter.y - 92, "三叉戟：回复150", "#d6ffe4", 18, 1.2);
          } else {
            fighter.chushiBonus = (fighter.chushiBonus || 0) + 50;
            addFloatingText(fighter.x, fighter.y - 92, "三叉戟：下次伤害+50", "#d6ffe4", 18, 1.2);
          }
        }
      }

      if (fighter.char.id === "manba") {
        if (fighter.manbaDefense > 0) {
          fighter.manbaDefense = Math.max(0, fighter.manbaDefense - delta);
          if (fighter.manbaDefense === 0 && !fighter.manbaHitThisDefense) {
            const target = primaryTargetFor(fighter);
            if (target) {
              fireProjectileAt(fighter, "football", target, {
                damage: 200,
                radius: 26,
                fromActive: true,
                skill: "钢门足球"
              });
            }
          }
        }
        if (fighter.revivePending) {
          fighter.manbaReviveTimer -= delta;
          if (fighter.manbaReviveTimer <= 0) {
            fighter.revivePending = false;
            fighter.manbaRevived = true;
            fighter.hp = Math.max(1, Math.round(fighter.maxHp * 0.25));
            const enemy = enemyOf(fighter);
            if (enemy) {
              const stolen = Math.round(enemy.hp * 0.1);
              enemy.hp = Math.max(1, enemy.hp - stolen);
              fighter.hp = Math.min(fighter.maxHp, fighter.hp + stolen);
            }
            fighter.skillCooldown = 0;
            addFloatingText(fighter.x, fighter.y - 100, "见背！", "#e8ddff", 30, 1.6);
            addShockwave(fighter.x, fighter.y, "#ba9dff", 150, 4);
          }
        }
      }

      if (fighter.redWarmTimer > 0) {
        fighter.redWarmTimer = Math.max(0, fighter.redWarmTimer - delta);
        if (!fighter.redWarmActive) {
          fighter.redWarmActive = true;
          fighter.damageMul *= 1.5;
        }
        if (fighter.redWarmTimer === 0 && fighter.redWarmActive) {
          fighter.redWarmActive = false;
          fighter.damageMul /= 1.5;
        }
      }
    }
  }

  function update(delta) {
    if (game.bossIntro && game.bossIntro.active) {
      updateBossIntro(delta);
      updateEffects(delta);
      return;
    }
    if (game.over) {
      updateEffects(delta);
      updateBossVictoryCutscene(delta);
      updateResult(delta);
      return;
    }

    game.elapsed += delta;
    if (game.elapsed + 1e-6 >= battleTimeLimit()) {
      finishBattleByTimeLimit();
      updateEffects(delta);
      return;
    }
    runScheduledActions();

    for (const fighter of game.fighters) {
      updateFighter(fighter, delta);
      if (game.over) {
        break;
      }
    }

    updateSpecialCharacters(delta);
    updateDormMechanics(delta);
    if (game.mode === "boss") {
      updateBoss(delta);
    }

    if (!game.over) {
      updateAutoCast();
      updateSoldiers(delta);
      updateFootballs(delta);
      checkMapEasterEggs(delta);
      checkDogTrip();
      for (let i = 0; i < game.fighters.length; i += 1) {
        for (let j = i + 1; j < game.fighters.length; j += 1) {
          resolveFighterCollision(game.fighters[i], game.fighters[j]);
        }
      }
      updateProjectiles(delta);
      updateDrains(delta);
      updateAirdrops(delta);
      updateSmokePools(delta);
      updateLightWaves(delta);
      updateDogs(delta);
      updateChickens(delta);
    }

    if (!game.over) {
      // 兜底：无论伤害由哪条延迟结算路径造成，只要一方全灭就结束对局
      checkVictory();
    }

    updateEffects(delta);
  }

  function showTowerAfterBattle() {
    if (game.resultShown) {
      return;
    }
    game.resultShown = true;
    if (game.winnerTeam === "red") {
      const cleared = towerState.floor;
      bumpAchievementStat("towerFloors");
      updateTowerBest(cleared);
      towerState.pendingUpgrade = true;
      towerState.choices = [];
      showScreen("tower-upgrade");
      renderTowerUpgrades();
      return;
    }
    endTowerRun(Math.max(0, towerState.floor - 1));
  }

  function endTowerRun(clearedFloors) {
    unlockAchievement("tower_done");
    towerState.runActive = false;
    towerState.pendingUpgrade = false;
    towerState.choices = [];
    resetTowerBuffs();
    clearTowerRunSave();
    updateTowerBest(clearedFloors);
    if (towerResultFloor) {
      towerResultFloor.textContent = String(clearedFloors);
    }
    if (towerResultBest) {
      towerResultBest.textContent = String(towerState.best);
    }
    showScreen("tower-result");
  }

  function showBattleResult() {
    if (!game.over) {
      return;
    }
    if (game.mode === "tower") {
      showTowerAfterBattle();
      playBattleEndCue();
      return;
    }
    game.resultShown = true;

    const winner = game.winner;
    if (winner) {
      if (winner.char.sprite) {
        resultImage.src = winner.char.sprite;
        resultImage.style.display = "";
        resultBall.style.display = "none";
      } else {
        resultImage.style.display = "none";
        resultBall.style.display = "grid";
        resultBall.textContent = characterBallLabel(winner.char);
        resultBall.style.setProperty("--ball", winner.char.color);
        resultBall.style.setProperty("--ball-light", winner.char.light);
        resultBall.style.setProperty("--ball-dark", winner.char.dark);
        resultBall.style.setProperty("--glow", winner.char.glow);
      }
      const teamName = game.winnerTeam === "red" ? "红队" : "蓝队";
      const redHp = teamFighters("red").reduce((sum, fighter) => sum + Math.max(0, fighter.hp), 0);
      const blueHp = teamFighters("blue").reduce((sum, fighter) => sum + Math.max(0, fighter.hp), 0);
      resultTitle.textContent = game.mode === "multi" ? `${teamName} 获胜` : `${winner.char.name} 获胜`;
      resultSubtitle.textContent = game.mode === "multi"
        ? (game.timeLimitReached
          ? `${battleTimeLimit()}秒时间到，按队伍总生命判定。红队 ${Math.ceil(redHp)} / 蓝队 ${Math.ceil(blueHp)}。`
          : `${teamName}击败了对方全队。`)
        : (game.timeLimitReached
          ? `${battleTimeLimit()}秒时间到，按剩余生命判定。${winner.char.name} 剩余 ${Math.ceil(winner.hp)} / 1000。`
          : `剩余生命 ${Math.ceil(winner.hp)} / 1000。可以再来一局，或重新选择角色。`);
      battleResult.style.setProperty(
        "--result-glow",
        game.mode === "multi"
          ? (game.winnerTeam === "red" ? "rgba(255, 107, 107, 0.24)" : "rgba(98, 168, 255, 0.24)")
          : winner.char.glow
      );
    } else {
      resultImage.style.display = "none";
      resultBall.style.display = "none";
      resultTitle.textContent = "平局";
      resultSubtitle.textContent = game.timeLimitReached
        ? `${battleTimeLimit()}秒时间到，双方队伍总生命相同，这一局判为平局。`
        : "双方同时倒下，这一局没有胜者。";
      battleResult.style.setProperty("--result-glow", "rgba(255, 209, 102, 0.14)");
    }

    if (game.mode === "boss") {
      const won = game.winnerTeam === "red";
      if (won) {
        const seconds = game.elapsed;
        const stars = seconds <= 120 ? 3 : seconds <= 150 ? 2 : seconds <= 210 ? 1 : 0;
        const reward = stars * 60;
        betState.coins += reward;
        saveBetCoins();
        updateCoinDisplays();
        resultTitle.textContent = "讨伐成功";
        resultSubtitle.textContent = `蒋王博士被击败 · ${"★".repeat(stars)}${"☆".repeat(3 - stars)} · 获得 ${reward} 竞猜币（用时 ${formatTime(game.elapsed)}）`;
        if (game.bossVictory && game.bossVictory.music) {
          try {
            game.bossVictory.music.pause();
          } catch (error) {
            // ignore audio errors
          }
        }
      } else {
        resultTitle.textContent = "挑战失败";
        resultSubtitle.textContent = "队伍全员倒下，蒋王博士仍在海峡后方。";
      }
      battleResult.style.setProperty("--result-glow", won ? "rgba(255, 209, 102, 0.28)" : "rgba(255, 90, 90, 0.2)");
    }

    battleResult.classList.add("is-open");
    battleResult.setAttribute("aria-hidden", "false");
    if (game.mode === "boss" && game.winnerTeam === "red") {
      playBossResultMusic();
    }
    replayBtn.focus({ preventScroll: true });
  }

  function hideBattleResult() {
    battleResult.classList.remove("is-open");
    battleResult.setAttribute("aria-hidden", "true");
    game.resultShown = false;
  }

  function drawArena() {
    const map = game.map || MAP_MAP.get("classic");
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#03070c";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    ctx.save();
    ctx.beginPath();
    ctx.rect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    ctx.clip();

    const fieldGradient = ctx.createLinearGradient(0, FIELD.top, 0, FIELD.bottom);
    fieldGradient.addColorStop(0, map.fieldTop);
    fieldGradient.addColorStop(0.55, map.fieldMid);
    fieldGradient.addColorStop(1, map.fieldBottom);
    // 先铺一层实色底，保证任何情况下场地都是亮的
    ctx.fillStyle = map.fieldMid || "#0a89dc";
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    ctx.fillStyle = fieldGradient;
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);

    const glow = ctx.createRadialGradient(
      WORLD.width / 2,
      WORLD.height * 0.22,
      20,
      WORLD.width / 2,
      WORLD.height * 0.22,
      Math.max(WORLD.width, WORLD.height) * 0.72
    );
    glow.addColorStop(0, "rgba(216, 255, 250, 0.16)");
    glow.addColorStop(0.55, "rgba(170, 245, 255, 0.035)");
    glow.addColorStop(1, "rgba(0, 30, 48, 0.17)");
    ctx.fillStyle = glow;
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);

    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = map.accent;
    ctx.font = `950 ${Math.min(WORLD.width * 0.19, WORLD.height * 0.24)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(map.watermark, WORLD.width / 2, WORLD.height / 2 + 4);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = map.accent;
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(map.tag, WORLD.width / 2, FIELD.top + 28);
    ctx.restore();

    ctx.lineWidth = 1;
    ctx.strokeStyle = map.grid;
    ctx.beginPath();
    for (let x = FIELD.left + 32; x < FIELD.right; x += 56) {
      ctx.moveTo(x, FIELD.top);
      ctx.lineTo(x, FIELD.bottom);
    }
    for (let y = FIELD.top + 32; y < FIELD.bottom; y += 56) {
      ctx.moveTo(FIELD.left, y);
      ctx.lineTo(FIELD.right, y);
    }
    ctx.stroke();

    drawMapEasterEggScene(map);

    const vignette = ctx.createRadialGradient(
      WORLD.width / 2,
      WORLD.height / 2,
      WORLD.width * 0.18,
      WORLD.width / 2,
      WORLD.height / 2,
      Math.hypot(WORLD.width, WORLD.height) * 0.55
    );
    vignette.addColorStop(0, "rgba(0, 35, 80, 0)");
    vignette.addColorStop(1, "rgba(0, 24, 61, 0.26)");
    ctx.fillStyle = vignette;
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);

    ctx.restore();

    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(194, 238, 255, 0.17)";
    ctx.strokeRect(FIELD.left + 1.5, FIELD.top + 1.5, FIELD.right - FIELD.left - 3, FIELD.bottom - FIELD.top - 3);

    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.fillRect(FIELD.left, FIELD.top, 45, 1);
    ctx.fillRect(FIELD.left, FIELD.top, 1, 55);
  }

  function drawMapEasterEggScene(map) {
    ctx.save();
    if (map.id === "playground") {
      ctx.strokeStyle = "rgba(255, 235, 172, 0.16)";
      ctx.lineWidth = 3;
      for (let index = 0; index < 4; index += 1) {
        ctx.beginPath();
        ctx.ellipse(WORLD.width / 2, WORLD.height / 2, WORLD.width * 0.37 + index * 34, WORLD.height * 0.26 + index * 22, 0, 0, TAU);
        ctx.stroke();
      }
      // 跑道分道线
      ctx.strokeStyle = "rgba(255, 235, 172, 0.12)";
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 16]);
      for (let index = 0; index < 3; index += 1) {
        ctx.beginPath();
        ctx.ellipse(WORLD.width / 2, WORLD.height / 2, WORLD.width * 0.3 + index * 46, WORLD.height * 0.2 + index * 30, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = "#ffe8a8";
      ctx.font = `800 14px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("操场跑道", WORLD.width / 2, FIELD.bottom - 26);
    } else if (map.id === "classroom") {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#d8ffe9";
      ctx.font = `800 20px ${FONT}`;
      ctx.textAlign = "left";
      ctx.fillText("上课别打架", FIELD.left + 28, FIELD.top + 58);
      ctx.strokeStyle = "rgba(216, 255, 239, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(FIELD.left + 24, FIELD.top + 38, 180, 34);
      // 课桌
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = "#b9f0d2";
      for (let row = 0; row < 2; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          const x = FIELD.left + 70 + col * 96;
          const y = FIELD.bottom - 120 + row * 52;
          ctx.fillRect(x, y, 54, 8);
          ctx.fillRect(x + 4, y + 8, 6, 14);
          ctx.fillRect(x + 44, y + 8, 6, 14);
        }
      }
    } else if (map.id === "cafeteria") {
      ctx.globalAlpha = 0.16;
      ctx.font = '30px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText("🍚", FIELD.right - 35, FIELD.top + 70);
      ctx.fillText("🍟", FIELD.right - 80, FIELD.top + 110);
      // 餐桌
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#ffe0a8";
      for (let index = 0; index < 3; index += 1) {
        const x = FIELD.left + 120 + index * 130;
        const y = FIELD.bottom - 90;
        ctx.beginPath();
        ctx.ellipse(x, y, 46, 20, 0, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 0.14;
      ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("🍜", FIELD.left + 120, FIELD.bottom - 120);
      ctx.fillText("🥤", FIELD.left + 380, FIELD.bottom - 120);
    } else if (map.id === "toilet") {
      ctx.globalAlpha = 0.15;
      ctx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText("🚽", FIELD.right - 40, FIELD.bottom - 44);
      ctx.beginPath();
      ctx.ellipse(FIELD.left + 120, FIELD.bottom - 105, 34, 9, 0.2, 0, TAU);
      ctx.fillStyle = "rgba(210, 251, 255, 0.22)";
      ctx.fill();
      // 瓷砖
      ctx.globalAlpha = 0.07;
      ctx.strokeStyle = "#cfefff";
      ctx.lineWidth = 1;
      for (let x = FIELD.left; x < FIELD.right; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.top);
        ctx.lineTo(x, FIELD.bottom);
        ctx.stroke();
      }
      for (let y = FIELD.top; y < FIELD.bottom; y += 64) {
        ctx.beginPath();
        ctx.moveTo(FIELD.left, y);
        ctx.lineTo(FIELD.right, y);
        ctx.stroke();
      }
    } else if (map.id === "dorm") {
      // 上下铺
      ctx.fillStyle = "rgba(255, 224, 184, 0.12)";
      ctx.strokeStyle = "rgba(255, 224, 184, 0.28)";
      ctx.lineWidth = 2;
      for (let side = 0; side < 2; side += 1) {
        const x = side === 0 ? FIELD.left + 54 : FIELD.right - 254;
        const y = FIELD.top + 76;
        ctx.fillRect(x, y, 200, 116);
        ctx.strokeRect(x, y, 200, 116);
        ctx.fillStyle = "rgba(255, 241, 214, 0.22)";
        ctx.fillRect(x + 12, y + 12, 46, 24);
        ctx.fillRect(x + 12, y + 66, 46, 24);
        ctx.fillStyle = "rgba(255, 224, 184, 0.12)";
        // 梯子
        ctx.strokeStyle = "rgba(255, 224, 184, 0.2)";
        ctx.beginPath();
        ctx.moveTo(x + 178, y + 8);
        ctx.lineTo(x + 178, y + 108);
        ctx.moveTo(x + 192, y + 8);
        ctx.lineTo(x + 192, y + 108);
        for (let rung = 0; rung < 4; rung += 1) {
          ctx.moveTo(x + 178, y + 18 + rung * 24);
          ctx.lineTo(x + 192, y + 18 + rung * 24);
        }
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 224, 184, 0.28)";
      }
      // 书桌与书
      const deskX = WORLD.width / 2 - 90;
      const deskY = FIELD.bottom - 96;
      ctx.fillStyle = "rgba(255, 224, 184, 0.13)";
      ctx.fillRect(deskX, deskY, 180, 10);
      ctx.fillRect(deskX + 8, deskY + 10, 8, 42);
      ctx.fillRect(deskX + 164, deskY + 10, 8, 42);
      ctx.fillStyle = "rgba(255, 241, 214, 0.18)";
      ctx.fillRect(deskX + 38, deskY - 14, 18, 14);
      ctx.fillRect(deskX + 60, deskY - 10, 14, 10);
      ctx.fillRect(deskX + 80, deskY - 18, 18, 18);
      // 吊灯
      for (let light = 0; light < 3; light += 1) {
        const lx = FIELD.left + 220 + light * 280;
        ctx.strokeStyle = "rgba(255, 224, 184, 0.14)";
        ctx.beginPath();
        ctx.moveTo(lx, FIELD.top);
        ctx.lineTo(lx, FIELD.top + 34);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(lx, FIELD.top + 40, 7, 0, TAU);
        ctx.fillStyle = "rgba(255, 230, 160, 0.4)";
        ctx.fill();
      }
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#ffe3b8";
      ctx.font = `800 16px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("熄灯后不要打架", WORLD.width / 2, FIELD.top + 44);
    } else {
      // 经典地图：中心徽记
      ctx.globalAlpha = 0.1;
      ctx.strokeStyle = "#bfe8ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(WORLD.width / 2, WORLD.height / 2, Math.min(WORLD.width, WORLD.height) * 0.18, 0, TAU);
      ctx.stroke();
      ctx.font = `900 26px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#bfe8ff";
      ctx.fillText("G304", WORLD.width / 2, WORLD.height / 2);
    }
    ctx.restore();
  }

  function spriteMetrics(fighter) {
    if (fighter.towerBall) {
      return { width: 76, height: 76, loaded: true, ball: true };
    }
    const image = spriteImages.get(fighter.char.id);
    if (!image || !image.complete || !image.naturalWidth) {
      return { width: 88 * FIGHTER_VISUAL_SCALE, height: 88 * FIGHTER_VISUAL_SCALE, loaded: false };
    }
    const isBoss = fighter.char && fighter.char.id === "boss_jiang";
    const maxWidth = (isBoss ? 130 : 120) * FIGHTER_VISUAL_SCALE;
    const maxHeight = (isBoss ? 120 : 96) * FIGHTER_VISUAL_SCALE;
    const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
    return {
      width: image.naturalWidth * scale,
      height: image.naturalHeight * scale,
      loaded: true
    };
  }

  function spriteCanvas(fighter) {
    return spriteCanvases.get(fighter.char.id) || null;
  }

  function drawStraits() {
    for (const strait of game.straits) {
      ctx.save();
      const gradient = ctx.createLinearGradient(strait.x1, 0, strait.x2, 0);
      gradient.addColorStop(0, "rgba(76, 207, 255, 0.16)");
      gradient.addColorStop(0.6, "rgba(76, 207, 255, 0.26)");
      gradient.addColorStop(1, "rgba(18, 113, 176, 0.34)");
      ctx.fillStyle = gradient;
      ctx.fillRect(strait.x1, strait.y - strait.height / 2, strait.x2 - strait.x1, strait.height);

      ctx.strokeStyle = "rgba(164, 239, 255, 0.36)";
      ctx.lineWidth = 2;
      for (let line = 0; line < 5; line += 1) {
        const lineY = strait.y - strait.height / 2 + 18 + line * (strait.height / 6);
        ctx.beginPath();
        for (let x = strait.x1; x <= strait.x2; x += 18) {
          const y = lineY + Math.sin(x * 0.035 + game.elapsed * 1.4 + line) * 5;
          if (x === strait.x1) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(198, 248, 255, 0.58)";
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("抬腕海峡", (strait.x1 + strait.x2) / 2, strait.y - strait.height / 2 + 14);
      ctx.restore();
    }
  }

  function drawAirdrops() {
    for (const drop of game.airdrops) {
      ctx.save();
      ctx.translate(drop.x, drop.y);
      ctx.strokeStyle = "rgba(255, 227, 154, 0.8)";
      ctx.fillStyle = "rgba(47, 69, 48, 0.9)";
      ctx.lineWidth = 2;
      roundRectPath(ctx, -22, -16, 44, 30, 4);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-22, -6);
      ctx.lineTo(22, -6);
      ctx.strokeStyle = "rgba(255, 227, 154, 0.45)";
      ctx.stroke();
      ctx.font = '18px "Segoe UI Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("📦", 0, 6);
      ctx.restore();
    }
  }

  function drawSmokePools() {
    for (const pool of game.smokePools) {
      const maxLife = pool.maxLife || 4;
      const fade = clamp(pool.life / maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.24 + fade * 0.2;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.radius * (1.15 - fade * 0.15), 0, TAU);
      ctx.fillStyle = "#7fe8b2";
      ctx.fill();
      ctx.globalAlpha = 0.5 + fade * 0.2;
      ctx.strokeStyle = "rgba(185, 255, 219, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.radius * 0.55, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLightWaves() {
    for (const wave of game.lightWaves) {
      const alpha = clamp(wave.life / wave.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.18 + alpha * 0.35;
      ctx.strokeStyle = "#eeddff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha *= 0.5;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, Math.max(1, wave.radius - 8), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDogs() {
    for (const dog of game.dogs) {
      ctx.save();
      ctx.font = '30px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🐶", dog.x, dog.y);
      if (dog.buffer > 0) {
        ctx.font = `700 9px ${FONT}`;
        ctx.fillStyle = "rgba(240, 230, 200, 0.85)";
        ctx.fillText(`缓冲 ${dog.buffer.toFixed(1)}s`, dog.x, dog.y - 26);
      }
      ctx.restore();
    }
  }

  function drawDormEffects() {
    for (const fighter of game.fighters) {
      if (fighter.entranceVisible === false || fighter.hp <= 0) {
        continue;
      }
      if (fighter.bondB426) {
        ctx.save();
        ctx.font = `900 10px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#9dffc0";
        ctx.fillText("B426", fighter.x, fighter.y - 78);
        ctx.restore();
      }
      if (!game.map || game.map.id !== "dorm") {
        continue;
      }
      if (fighter.dormWatchTimer > 0) {
        ctx.save();
        ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⌚", fighter.x, fighter.y - 88);
        ctx.font = `800 9px ${FONT}`;
        ctx.fillStyle = "#ffe6a7";
        ctx.fillText("五块二", fighter.x, fighter.y - 70);
        ctx.restore();
      }
      if (fighter.dormCorpseTimer > 0) {
        ctx.save();
        ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("💀", fighter.x, fighter.y - 88);
        ctx.font = `800 9px ${FONT}`;
        ctx.fillStyle = "#c9ffe0";
        ctx.fillText("死尸大赛", fighter.x, fighter.y - 70);
        ctx.restore();
      }
    }
  }

  function drawChickens() {
    for (const chicken of game.chickens) {
      ctx.save();
      const glow = ctx.createRadialGradient(chicken.x, chicken.y, 4, chicken.x, chicken.y, 48);
      glow.addColorStop(0, "rgba(255, 232, 130, 0.68)");
      glow.addColorStop(1, "rgba(255, 210, 80, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(chicken.x, chicken.y, 48, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 238, 160, 0.45)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(chicken.x, chicken.y - 62);
      ctx.lineTo(chicken.x, chicken.y - 20);
      ctx.stroke();
      ctx.font = '52px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(60, 30, 0, 0.95)";
      ctx.shadowBlur = 10;
      ctx.fillText("🍗", chicken.x, chicken.y);
      ctx.restore();
    }
  }

  function drawDrains() {    for (const drain of game.drains) {
      ctx.save();
      ctx.translate(drain.x, drain.y);
      ctx.beginPath();
      ctx.ellipse(0, 0, drain.radius, drain.radius * 0.58, 0, 0, TAU);
      ctx.fillStyle = "rgba(95, 70, 24, 0.72)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 209, 102, 0.8)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, drain.radius * 0.55, drain.radius * 0.32, 0, 0, TAU);
      ctx.fillStyle = "rgba(255, 218, 120, 0.28)";
      ctx.fill();
      ctx.restore();
    }
  }


  function drawSoldiers() {
    for (const soldier of game.soldiers) {
      if (soldier.hp <= 0) {
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(soldier.x, soldier.y + 22, 28, 8, 0, 0, TAU);
      ctx.fillStyle = "rgba(0, 15, 34, 0.3)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(soldier.x, soldier.y, 30, 0, TAU);
      ctx.fillStyle = "rgba(120, 200, 255, 0.34)";
      ctx.fill();
      ctx.strokeStyle = "rgba(220, 248, 255, 0.95)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.shadowColor = "rgba(150, 220, 255, 0.9)";
      ctx.shadowBlur = 12;
      ctx.font = '38px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🥶", soldier.x, soldier.y - 1);
      ctx.restore();
    }
  }

  function drawFootballs() {
    for (const football of game.footballs) {
      ctx.save();
      if (football.speed > 0) {
        for (let index = 0; index < 4; index += 1) {
          const distance = 12 + index * 12;
          ctx.beginPath();
          ctx.arc(
            football.x - football.dirX * distance,
            football.y - football.dirY * distance,
            football.r * (0.45 - index * 0.06),
            0,
            TAU
          );
          ctx.fillStyle = `rgba(255, 255, 255, ${0.12 - index * 0.022})`;
          ctx.fill();
        }
      }
      ctx.beginPath();
      ctx.ellipse(football.x, football.y + 18, 26, 7, 0, 0, TAU);
      ctx.fillStyle = "rgba(0, 15, 34, 0.28)";
      ctx.fill();
      ctx.globalAlpha = football.speed > 0 ? 1 : 0.72;
      ctx.font = '38px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚽", football.x, football.y);
      if (football.speed > 0) {
        ctx.beginPath();
        ctx.arc(football.x, football.y, 27, 0, TAU);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function grandmaPosition(fighter) {
    return {
      x: fighter.x + 62,
      y: fighter.y + 46 + Math.sin(game.elapsed * 3 + fighter.player) * 3
    };
  }

  function drawGrandma(fighter) {
    if (!fighter.grandma || fighter.grandma.hp <= 0) {
      return;
    }
    const position = grandmaPosition(fighter);
    ctx.save();
    ctx.globalAlpha = fighter.hp <= 0 ? 0.3 : 1;
    ctx.beginPath();
    ctx.arc(position.x, position.y, 25, 0, TAU);
    ctx.fillStyle = "rgba(255, 155, 189, 0.2)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 196, 215, 0.72)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '33px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🙆", position.x, position.y);
    ctx.font = `800 9px ${FONT}`;
    ctx.fillStyle = "rgba(255, 221, 232, 0.92)";
    ctx.fillText("姥姥", position.x, position.y + 31);
    ctx.restore();
  }

  function drawUnitHealthBars() {
    for (const soldier of game.soldiers) {
      if (soldier.hp <= 0) {
        continue;
      }
      const width = 48;
      const x = soldier.x - width / 2;
      const y = soldier.y - 38;
      roundRectPath(ctx, x, y, width, 7, 3.5);
      ctx.fillStyle = "rgba(2, 10, 19, 0.86)";
      ctx.fill();
      const ratio = clamp(soldier.hp / soldier.maxHp, 0, 1);
      if (ratio > 0) {
        roundRectPath(ctx, x + 1.5, y + 1.5, (width - 3) * ratio, 4, 2);
        ctx.fillStyle = "#79d8ff";
        ctx.fill();
      }
    }

    for (const fighter of game.fighters) {
      if (!fighter.grandma || fighter.grandma.hp <= 0) {
        continue;
      }
      const position = grandmaPosition(fighter);
      const width = 62;
      const x = position.x - width / 2;
      const y = position.y - 29;
      roundRectPath(ctx, x, y, width, 7, 3.5);
      ctx.fillStyle = "rgba(2, 10, 19, 0.86)";
      ctx.fill();
      const ratio = clamp(fighter.grandma.hp / fighter.grandma.maxHp, 0, 1);
      if (ratio > 0) {
        roundRectPath(ctx, x + 1.5, y + 1.5, (width - 3) * ratio, 4, 2);
        ctx.fillStyle = "#ff9bbd";
        ctx.fill();
      }
    }
  }

  function drawFighter(fighter) {
    const character = fighter.char;
    const metrics = spriteMetrics(fighter);
    const bob = character.id === "rengzi" && fighter.jumpRope > 0
      ? Math.sin(game.elapsed * 16) * 4
      : Math.sin(game.elapsed * 2.4 + fighter.player) * 1.8;
    const centerY = fighter.y + bob;

    if (fighter.dash && fighter.dash.phase === "lock" && fighter.dash.target) {
      const target = fighter.dash.target;
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = rgba(character.color, 0.5);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fighter.x, fighter.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(target.x, target.y, (target.r || 22) + 12 + Math.sin(game.elapsed * 8) * 3, 0, TAU);
      ctx.strokeStyle = rgba(character.color, 0.7);
      ctx.stroke();
      ctx.restore();
    }

    if (fighter.dash && fighter.dash.phase === "dash") {
      ctx.save();
      ctx.strokeStyle = rgba(character.light, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fighter.x, centerY);
      ctx.lineTo(
        fighter.x + Math.cos(fighter.facing) * 84,
        centerY + Math.sin(fighter.facing) * 84
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(
        fighter.x + Math.cos(fighter.facing) * 96,
        centerY + Math.sin(fighter.facing) * 96
      );
      ctx.lineTo(
        fighter.x + Math.cos(fighter.facing + 2.6) * 22 + Math.cos(fighter.facing) * 84,
        centerY + Math.sin(fighter.facing + 2.6) * 22 + Math.sin(fighter.facing) * 84
      );
      ctx.lineTo(
        fighter.x + Math.cos(fighter.facing - 2.6) * 22 + Math.cos(fighter.facing) * 84,
        centerY + Math.sin(fighter.facing - 2.6) * 22 + Math.sin(fighter.facing) * 84
      );
      ctx.closePath();
      ctx.fillStyle = rgba(character.light, 0.42);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(fighter.x, fighter.y + metrics.height * 0.42, metrics.width * 0.34, 11, 0, 0, TAU);
    ctx.fillStyle = "rgba(0, 20, 48, 0.26)";
    ctx.fill();
    ctx.restore();

    if (fighter.dash && !fighter.towerBall) {
      const ghostCanvas = spriteCanvas(fighter);
      for (let index = 0; index < fighter.trail.length; index += 1) {
        const point = fighter.trail[index];
        const alpha = ((index + 1) / fighter.trail.length) * 0.13;
        if (ghostCanvas) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(
            ghostCanvas,
            point.x - metrics.width / 2,
            point.y - metrics.height / 2,
            metrics.width,
            metrics.height
          );
          ctx.globalAlpha = 1;
        }
      }
    }

    if (fighter.stunTimer > 0) {
      const pulse = 0.6 + Math.sin(game.elapsed * 20) * 0.2;
      ctx.save();
      ctx.strokeStyle = rgba("#ffe39a", pulse);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y, 58 + Math.sin(game.elapsed * 8) * 4, 0, TAU);
      ctx.stroke();
      for (let index = 0; index < 5; index += 1) {
        const angle = game.elapsed * 3 + (index * TAU) / 5;
        ctx.beginPath();
        ctx.arc(
          fighter.x + Math.cos(angle) * 52,
          centerY - 48 + Math.sin(angle) * 10,
          3,
          0,
          TAU
        );
        ctx.fillStyle = "rgba(255, 227, 154, 0.82)";
        ctx.fill();
      }
      ctx.restore();
    }

    if (fighter.hp <= 0) {
      ctx.globalAlpha = 0.35;
    }

    if (fighter.towerBall) {
      const radius = fighter.r || 30;
      const gradient = ctx.createRadialGradient(
        fighter.x - radius * 0.32,
        centerY - radius * 0.36,
        radius * 0.12,
        fighter.x,
        centerY,
        radius * 1.06
      );
      gradient.addColorStop(0, fighter.towerLight || fighter.towerColor);
      gradient.addColorStop(0.58, fighter.towerColor);
      gradient.addColorStop(1, fighter.towerDark || fighter.towerColor);
      ctx.beginPath();
      ctx.arc(fighter.x, centerY, radius, 0, TAU);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `900 ${Math.round(radius * 0.58)}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(10, 20, 28, 0.78)";
      ctx.fillText("球", fighter.x, centerY + 1);
      ctx.beginPath();
      ctx.arc(fighter.x - radius * 0.36, centerY - radius * 0.42, radius * 0.16, 0, TAU);
      ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
      ctx.fill();
    } else if (metrics.loaded) {
      const characterCanvas = spriteCanvas(fighter);
      if (characterCanvas) {
        ctx.drawImage(
          characterCanvas,
          fighter.x - metrics.width / 2,
          centerY - metrics.height / 2,
          metrics.width,
          metrics.height
        );
      } else {
        ctx.fillStyle = character.color;
        ctx.beginPath();
        ctx.arc(fighter.x, centerY, 44 * FIGHTER_VISUAL_SCALE, 0, TAU);
        ctx.fill();
      }
    } else {
      const lutouScale = fighter.superflyScale || 1;
      const ballRadius = 44 * FIGHTER_VISUAL_SCALE * lutouScale;
      const gradient = ctx.createRadialGradient(
        fighter.x - 15 * lutouScale * FIGHTER_VISUAL_SCALE,
        centerY - 18 * lutouScale * FIGHTER_VISUAL_SCALE,
        6,
        fighter.x,
        centerY,
        ballRadius + 2
      );
      gradient.addColorStop(0, character.light);
      gradient.addColorStop(0.55, character.color);
      gradient.addColorStop(1, character.dark);
      ctx.beginPath();
      ctx.arc(fighter.x, centerY, ballRadius, 0, TAU);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.font = `800 ${Math.round(22 * lutouScale * FIGHTER_VISUAL_SCALE)}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(5, 15, 25, 0.82)";
      ctx.fillText(characterBallLabel(character), fighter.x, centerY);
      ctx.save();
      ctx.beginPath();
      ctx.arc(
        fighter.x,
        centerY - 15 * lutouScale * FIGHTER_VISUAL_SCALE,
        10 * lutouScale * FIGHTER_VISUAL_SCALE,
        0.2,
        2.2
      );
      ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.globalAlpha = 1;

    if (fighter.char.id === "zhubi" && !fighter.spearOut) {
      ctx.save();
      ctx.translate(fighter.x, centerY);
      ctx.rotate(fighter.facing);
      ctx.translate(28, -14);
      ctx.beginPath();
      ctx.moveTo(-56, 0);
      ctx.lineTo(56, 0);
      ctx.strokeStyle = "#8a6b2f";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(56, 0);
      ctx.lineTo(78, 0);
      ctx.lineTo(56, 10);
      ctx.closePath();
      ctx.fillStyle = "#e6d08a";
      ctx.fill();
      ctx.strokeStyle = "#5f4919";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    if (fighter.char.id === "zhubi" && fighter.zhubiLinChongTimer > 0) {
      const pulse = 0.7 + Math.sin(game.elapsed * 8) * 0.2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(fighter.x, centerY, 52, 0, TAU);
      ctx.strokeStyle = `rgba(255, 220, 120, ${pulse * 0.85})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = `800 11px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff3c3";
      ctx.fillText("林冲", fighter.x, centerY - 66);
      ctx.restore();
    }

    if (fighter.redWarmTimer > 0) {
      const warmRadius = fighter.towerBall ? (fighter.r || 30) : 44 * FIGHTER_VISUAL_SCALE;
      const warmGradient = ctx.createRadialGradient(
        fighter.x,
        centerY - warmRadius * 0.2,
        warmRadius * 0.1,
        fighter.x,
        centerY,
        warmRadius
      );
      warmGradient.addColorStop(0, "rgba(255, 70, 50, 0.22)");
      warmGradient.addColorStop(1, "rgba(210, 20, 10, 0.5)");
      ctx.save();
      ctx.beginPath();
      ctx.arc(fighter.x, centerY, warmRadius, 0, TAU);
      ctx.fillStyle = warmGradient;
      ctx.fill();
      ctx.restore();
    }

    if (fighter.char.id === "rengzi" && fighter.jumpRope > 0) {
      const swing = Math.sin(game.elapsed * 14) * 0.5;
      ctx.save();
      ctx.strokeStyle = "rgba(233, 224, 255, 0.88)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fighter.x, centerY + 18, 58, 24, swing, 0, TAU);
      ctx.stroke();
      ctx.restore();
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#e9e0ff";
      ctx.fillText("跳绳加速", fighter.x, centerY + 60);
    }

    if (fighter.char.id === "chougei" && fighter.smokeTimer > 0) {
      const pulse = 0.72 + Math.sin(game.elapsed * 4) * 0.08;
      ctx.save();
      for (let index = 0; index < 4; index += 1) {
        const angle = game.elapsed * 0.7 + (index * TAU) / 4;
        ctx.beginPath();
        ctx.arc(
          fighter.x + Math.cos(angle) * (42 + index * 4),
          centerY + Math.sin(angle) * 28,
          28 + index * 4,
          0,
          TAU
        );
        ctx.fillStyle = `rgba(151, 255, 232, ${0.055 + index * 0.012})`;
        ctx.fill();
      }
      ctx.strokeStyle = rgba("#9dffe8", pulse * 0.42);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(fighter.x, centerY, 74, 0, TAU);
      ctx.stroke();
      ctx.restore();
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#9dffe8";
      ctx.fillText("烟雾 · 技能掠过", fighter.x, centerY + 62);
    }

    if (fighter.poison) {
      ctx.save();
      for (let index = 0; index < 4; index += 1) {
        const angle = game.elapsed * 2 + (index * TAU) / 4;
        const rise = Math.sin(game.elapsed * 3 + index) * 8;
        ctx.beginPath();
        ctx.arc(
          fighter.x + Math.cos(angle) * 34,
          centerY - 30 + rise - index * 9,
          3.5,
          0,
          TAU
        );
        ctx.fillStyle = "rgba(158, 255, 111, 0.66)";
        ctx.fill();
      }
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#b9ff7f";
      ctx.fillText("中毒", fighter.x, centerY + 54);
      ctx.restore();
    }

    if (fighter.silenceTimer > 0) {
      ctx.save();
      ctx.font = `800 11px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255, 227, 154, 0.9)";
      ctx.fillText("封", fighter.x, centerY - metrics.height * 0.48 - 8);
      ctx.strokeStyle = "rgba(255, 227, 154, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(fighter.x, centerY - metrics.height * 0.48 - 8, 10, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (fighter.char.id === "xiaotou" && fighter.lowHpStacks > 0) {
      const aura = 0.18 + Math.sin(game.elapsed * 7) * 0.05;
      ctx.save();
      ctx.strokeStyle = rgba("#75e6a6", 0.5 + aura);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fighter.x, centerY, Math.max(metrics.width, metrics.height) * 0.47, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (fighter.squat) {
      const pulse = 0.5 + Math.sin(game.elapsed * 5) * 0.18;
      ctx.save();
      ctx.strokeStyle = rgba("#8dffb1", pulse);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fighter.x, centerY + metrics.height * 0.36, metrics.width * 0.38, 18, 0, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "rgba(103, 242, 143, 0.08)";
      ctx.fill();
      ctx.restore();
      ctx.font = `700 10px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#a5ffc1";
      ctx.fillText("开大 · 2秒+75 · 3.5秒💧", fighter.x, centerY + metrics.height * 0.48);
    }

    drawGrandma(fighter);
  }

  function projectileColor(projectile) {
    switch (projectile.type) {
      case "drain":
        return "#8fe7ff";
      case "wool":
        return "#d9dee5";
      case "part":
        return "#c7d5e2";
      case "rice":
        return "#ffe9a8";
      case "fries":
        return "#ffd166";
      case "urine":
        return "#d8ff8f";
      case "soldierBullet":
        return "#9be4ff";
      case "chougeiBullet":
        return "#ffb27a";
      case "zhaodiao":
        return "#f0b29a";
      case "zhaodiaoSmall":
        return "#f2b69a";
      case "zhubi":
        return "#e6d08a";
      case "basketball":
        return "#ff9c5a";
      case "meatball":
        return "#f0b29a";
      case "fish":
        return "#9fd8ff";
      case "slipper":
        return "#c9b27a";
      case "pea":
        return "#8dff9d";
      case "fist":
        return "#ffd1d1";
      case "knife":
        return "#e8f4ff";
      case "sniper":
        return "#fff1bd";
      default:
        return "#ffffff";
    }
  }

  function drawProjectiles() {
    for (const projectile of game.projectiles) {
      const trailColor = projectileColor(projectile);
      for (let index = 0; index < projectile.trail.length; index += 1) {
        const point = projectile.trail[index];
        const alpha = ((index + 1) / projectile.trail.length) * 0.16;
        ctx.beginPath();
        ctx.arc(point.x, point.y, projectile.radius * (0.3 + index * 0.06), 0, TAU);
        ctx.fillStyle = rgba(trailColor, alpha);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(projectile.x, projectile.y);

      if (projectile.type === "drain") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius + 6, 0, TAU);
        ctx.fillStyle = "rgba(91, 217, 255, 0.14)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius, 0, TAU);
        ctx.fillStyle = "#031421";
        ctx.fill();
        ctx.strokeStyle = "#63d7ff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(141, 235, 255, 0.65)";
        ctx.lineWidth = 1.5;
        for (let index = 0; index < 3; index += 1) {
          ctx.beginPath();
          ctx.arc(0, 0, 4 + index * 3.2, index * 2.1, index * 2.1 + 4.2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, TAU);
        ctx.fillStyle = "#b9f5ff";
        ctx.fill();
      } else if (projectile.type === "wool") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius + 7, 0, TAU);
        ctx.fillStyle = "rgba(226, 237, 247, 0.14)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius, 0, TAU);
        const gradient = ctx.createRadialGradient(-7, -8, 2, 0, 0, projectile.radius);
        gradient.addColorStop(0, "#f4f7fa");
        gradient.addColorStop(0.55, "#9aa7b4");
        gradient.addColorStop(1, "#515f6d");
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = "rgba(48, 59, 70, 0.7)";
        ctx.lineWidth = 1.1;
        for (let index = 0; index < 4; index += 1) {
          const angle = index * 1.7 + 0.3;
          ctx.beginPath();
          ctx.arc(Math.cos(angle) * 5, Math.sin(angle) * 5, 10 + index * 1.5, angle, angle + 3.4);
          ctx.stroke();
        }
      } else if (projectile.type === "part") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        for (let index = 0; index < 8; index += 1) {
          const angle = (index * TAU) / 8;
          const radius = index % 2 === 0 ? 20 : 13;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          if (index === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.closePath();
        ctx.fillStyle = "#c9d8e5";
        ctx.fill();
        ctx.strokeStyle = "#657a8c";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, TAU);
        ctx.fillStyle = "#3a4d5e";
        ctx.fill();
        ctx.font = `800 10px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#e9f7ff";
        ctx.fillText("件", 0, 1);
      } else if (projectile.type === "soldierBullet") {
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, TAU);
        ctx.fillStyle = "rgba(136, 226, 255, 0.24)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, TAU);
        ctx.fillStyle = "#d5f6ff";
        ctx.fill();
      } else if (projectile.type === "chougeiBullet") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, TAU);
        ctx.fillStyle = "rgba(255, 170, 112, 0.18)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, TAU);
        ctx.fillStyle = "#ffe0b8";
        ctx.fill();
        ctx.strokeStyle = "#ff914f";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = `800 9px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#612b00";
        ctx.fillText(String(projectile.damage), 0, 0);
      } else if (projectile.type === "urine") {
        ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("💧", 0, 0);
      } else if (projectile.type === "rice") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, TAU);
        ctx.fillStyle = "rgba(255, 232, 157, 0.16)";
        ctx.fill();
        ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🍜", 0, 0);
      } else if (projectile.type === "fries") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.arc(0, 0, 23, 0, TAU);
        ctx.fillStyle = "rgba(255, 193, 96, 0.18)";
        ctx.fill();
        ctx.font = '26px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🍟", 0, 0);
      } else if (projectile.type === "zhaodiao" || projectile.type === "zhaodiaoSmall") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius + 7, 0, TAU);
        ctx.fillStyle = "rgba(240, 178, 154, 0.16)";
        ctx.fill();
        const meatGradient = ctx.createRadialGradient(-6, -7, 2, 0, 0, projectile.radius);
        meatGradient.addColorStop(0, "#ffe0cf");
        meatGradient.addColorStop(0.55, "#f0b29a");
        meatGradient.addColorStop(1, "#c97a60");
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius, 0, TAU);
        ctx.fillStyle = meatGradient;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 240, 230, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (projectile.type === "zhubi") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.moveTo(-56, 0);
        ctx.lineTo(56, 0);
        ctx.strokeStyle = "#8a6b2f";
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(56, 0);
        ctx.lineTo(78, 0);
        ctx.lineTo(56, 10);
        ctx.closePath();
        ctx.fillStyle = "#e6d08a";
        ctx.fill();
        ctx.strokeStyle = "#5f4919";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (projectile.type === "basketball") {
        ctx.font = '36px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🏀", 0, 0);
      } else if (projectile.type === "meatball") {
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius, 0, TAU);
        ctx.fillStyle = "#f0b29a";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (projectile.type === "fish") {
        ctx.font = '36px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🐟", 0, 0);
      } else if (projectile.type === "slipper") {
        ctx.font = '24px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🩴", 0, 0);
      } else if (projectile.type === "pea") {
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius + 2.5, 0, TAU);
        ctx.fillStyle = "rgba(141, 255, 157, 0.16)";
        ctx.fill();
        const peaGradient = ctx.createRadialGradient(-2, -2.5, 1, 0, 0, projectile.radius);
        peaGradient.addColorStop(0, "#e0ffe4");
        peaGradient.addColorStop(0.55, "#8dff9d");
        peaGradient.addColorStop(1, "#2f9e45");
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius, 0, TAU);
        ctx.fillStyle = peaGradient;
        ctx.fill();
        ctx.strokeStyle = "rgba(220, 255, 228, 0.55)";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (projectile.type === "fist") {
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius + 3, 0, TAU);
        ctx.fillStyle = "rgba(255, 209, 209, 0.2)";
        ctx.fill();
        ctx.font = '18px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("👊", 0, 0);
      } else if (projectile.type === "orb") {
        const orbColor = (projectile.owner && projectile.owner.char && projectile.owner.char.color) || "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius + 3, 0, TAU);
        ctx.fillStyle = rgba(orbColor, 0.18);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, projectile.radius, 0, TAU);
        ctx.fillStyle = orbColor;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (projectile.type === "knife") {
        ctx.rotate(projectile.rotation);
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(10, -6);
        ctx.lineTo(16, 0);
        ctx.lineTo(10, 6);
        ctx.closePath();
        const bladeGradient = ctx.createLinearGradient(-16, 0, 16, 0);
        bladeGradient.addColorStop(0, "#8fa8bb");
        bladeGradient.addColorStop(0.6, "#eaf6ff");
        bladeGradient.addColorStop(1, "#ffffff");
        ctx.fillStyle = bladeGradient;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(-22, -3);
        ctx.lineTo(-22, 3);
        ctx.closePath();
        ctx.fillStyle = "#6b4a2f";
        ctx.fill();
      } else if (projectile.type === "sniper") {
        ctx.rotate(Math.atan2(projectile.vy, projectile.vx));
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(10, 0);
        ctx.strokeStyle = "#ffe08b";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(18, 0);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(18, 0, 2.5, 0, TAU);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function drawEffects() {
    for (const particle of game.particles) {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, TAU);
      ctx.fillStyle = rgba(particle.color, alpha * 0.82);
      ctx.fill();
    }

    for (const shockwave of game.shockwaves) {
      const alpha = clamp(shockwave.life / shockwave.maxLife, 0, 1);
      ctx.beginPath();
      ctx.arc(shockwave.x, shockwave.y, shockwave.radius, 0, TAU);
      ctx.lineWidth = shockwave.width;
      ctx.strokeStyle = rgba(shockwave.color, alpha * 0.44);
      ctx.stroke();
    }
  }

  function drawHealthBar(fighter) {
    const metrics = spriteMetrics(fighter);
    const teamLayout = game.mode === "multi" || game.mode === "tower";
    const barWidth = teamLayout ? 150 : 196;
    const barHeight = teamLayout ? 18 : 22;
    const gap = 12;
    let x = clamp(fighter.x - barWidth / 2, FIELD.left + 9, FIELD.right - barWidth - 9);
    let y = fighter.y - metrics.height / 2 - gap - barHeight;

    if (y < FIELD.top + 9) {
      y = fighter.y + metrics.height / 2 + gap;
    }

    const ratio = clamp(fighter.hp / fighter.maxHp, 0, 1);
    const innerX = x + 3;
    const innerY = y + 3;
    const innerWidth = barWidth - 6;
    const innerHeight = barHeight - 6;
    const fillWidth = innerWidth * ratio;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;
    roundRectPath(ctx, x, y, barWidth, barHeight, 8);
    ctx.fillStyle = "rgba(3, 8, 14, 0.95)";
    ctx.fill();
    ctx.restore();

    roundRectPath(ctx, x, y, barWidth, barHeight, 8);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(238, 250, 255, 0.35)";
    ctx.stroke();

    if (fillWidth > 0.5) {
      const fillGradient = ctx.createLinearGradient(innerX, 0, innerX + innerWidth, 0);
      if (ratio > 0.55) {
        fillGradient.addColorStop(0, "#79f89b");
        fillGradient.addColorStop(1, "#31c760");
      } else if (ratio > 0.25) {
        fillGradient.addColorStop(0, "#ffe07a");
        fillGradient.addColorStop(1, "#e7a62d");
      } else {
        fillGradient.addColorStop(0, "#ff8a8a");
        fillGradient.addColorStop(1, "#db3d4e");
      }
      roundRectPath(ctx, innerX, innerY, fillWidth, innerHeight, 6);
      ctx.fillStyle = fillGradient;
      ctx.fill();

      const gloss = ctx.createLinearGradient(0, innerY, 0, innerY + innerHeight);
      gloss.addColorStop(0, "rgba(255, 255, 255, 0.32)");
      gloss.addColorStop(0.48, "rgba(255, 255, 255, 0.04)");
      gloss.addColorStop(1, "rgba(0, 0, 0, 0.08)");
      roundRectPath(ctx, innerX, innerY, fillWidth, innerHeight, 6);
      ctx.fillStyle = gloss;
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(4, 20, 14, 0.25)";
    ctx.lineWidth = 1;
    for (let mark = 1; mark < 4; mark += 1) {
      const markX = innerX + (innerWidth * mark) / 4;
      ctx.beginPath();
      ctx.moveTo(markX, innerY);
      ctx.lineTo(markX, innerY + innerHeight);
      ctx.stroke();
    }

    ctx.font = `800 ${teamLayout ? 9 : 11}px ${FONT}`;
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 4;
    ctx.textAlign = "left";
    ctx.fillStyle = fighter.towerBall ? fighter.towerLight : fighter.char.light;
    ctx.fillText(`${fighter.displayLabel || `P${fighter.player}`} ${fighter.displayName || fighter.char.name}`, x + 10, y + barHeight / 2 + 0.5);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(Math.ceil(fighter.hp)), x + barWidth - 10, y + barHeight / 2 + 0.5);
    ctx.shadowBlur = 0;
  }

  function drawSkillBanners() {
    for (let index = 0; index < game.banners.length; index += 1) {
      const banner = game.banners[index];
      const progress = 1 - banner.life / banner.maxLife;
      const fadeIn = clamp((banner.maxLife - banner.life) * 8, 0, 1);
      const fadeOut = clamp(banner.life * 3, 0, 1);
      const alpha = fadeIn * fadeOut;
      const scale = 1 + Math.sin(Math.min(1, progress * 1.8) * Math.PI) * 0.06;
      const y = 124 + index * 82 - Math.min(10, progress * 14);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(WORLD.width / 2, y);
      ctx.scale(scale, scale);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 44px ${FONT}`;
      const textWidth = ctx.measureText(banner.text).width;
      const plateWidth = Math.max(220, textWidth + 74);
      roundRectPath(ctx, -plateWidth / 2, -42, plateWidth, 80, 16);
      ctx.fillStyle = "rgba(3, 10, 18, 0.76)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = rgba(banner.color, 0.36);
      ctx.stroke();

      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(3, 9, 17, 0.82)";
      ctx.strokeText(banner.text, 0, -8);
      ctx.fillStyle = banner.color;
      ctx.fillText(banner.text, 0, -8);
      ctx.font = `700 10px ${FONT}`;
      ctx.fillStyle = "#eaf9ff";
      ctx.fillText(banner.player ? `P${banner.player} · 技能释放` : "计时结束", 0, 27);
      ctx.restore();
    }
  }

  function drawFloatingTexts() {
    for (const text of game.floatingTexts) {
      const alpha = clamp(text.life / text.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${text.size}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(3, 9, 17, 0.82)";
      ctx.strokeText(text.text, text.x, text.y);
      ctx.fillStyle = text.color;
      ctx.fillText(text.text, text.x, text.y);
      ctx.restore();
    }
  }

  function drawPauseOverlay() {
    ctx.fillStyle = "rgba(2, 8, 16, 0.42)";
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);

    const width = 246;
    const height = 92;
    const x = (WORLD.width - width) / 2;
    const y = (WORLD.height - height) / 2;

    roundRectPath(ctx, x, y, width, height, 15);
    ctx.fillStyle = "rgba(4, 12, 22, 0.86)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(166, 214, 248, 0.25)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 24px ${FONT}`;
    ctx.fillStyle = "#eef8ff";
    ctx.fillText("已暂停", WORLD.width / 2, y + 33);

    ctx.font = `500 12px ${FONT}`;
    ctx.fillStyle = "#8da4ba";
    ctx.fillText("按空格或点击「继续」恢复", WORLD.width / 2, y + 62);
  }

  function drawGameOverOverlay() {
    ctx.fillStyle = "rgba(2, 8, 16, 0.3)";
    ctx.fillRect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `900 82px ${FONT}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = "rgba(4, 10, 18, 0.8)";
    ctx.strokeText("K.O.", WORLD.width / 2, WORLD.height / 2);
    ctx.fillStyle = "#ffdf8a";
    ctx.fillText("K.O.", WORLD.width / 2, WORLD.height / 2);
  }

  function render() {
    const scaleX = canvas.width / WORLD.width;
    const scaleY = canvas.height / WORLD.height;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    // 每帧重置画布状态，避免上一帧的透明度/阴影/虚线残留导致场地变暗
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(WORLD.width / 2, WORLD.height / 2);
    ctx.scale(battleCamera.scale, battleCamera.scale);
    ctx.translate(-battleCamera.x, -battleCamera.y);

    drawArena();

    ctx.save();
    ctx.beginPath();
    ctx.rect(FIELD.left, FIELD.top, FIELD.right - FIELD.left, FIELD.bottom - FIELD.top);
    ctx.clip();

    drawStraits();
    drawSoldiers();
    drawFootballs();
    drawDrains();
    drawAirdrops();
    drawSmokePools();
    drawLightWaves();
    drawDogs();
    if (game.mode === "boss") {
      drawBossWorld();
    }
    drawEffects();
    drawProjectiles();

    for (const fighter of game.fighters) {
      if (fighter.entranceVisible !== false) {
        drawFighter(fighter);
      }
    }

    drawDormEffects();

    if (game.bossVictory && game.bossVictory.active) {
      drawBossVictoryFlag();
    }

    drawChickens();

    if (settings.healthBars && !game.preludeActive) {
      for (const fighter of game.fighters) {
        if (fighter.entranceVisible !== false) {
          drawHealthBar(fighter);
        }
      }
      drawUnitHealthBars();
    }

    drawSkillBanners();
    drawFloatingTexts();
    if (game.bossIntro && game.bossIntro.active) {
      drawBossIntroCountdown(game.bossIntro);
    }

    if (game.over) {
      const bossVictory = game.mode === "boss" && game.winnerTeam === "red";
      if (!bossVictory) {
        drawGameOverOverlay();
      }
    } else if (game.paused) {
      drawPauseOverlay();
    }

    ctx.restore();
    ctx.restore();

    ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, WORLD.width - 1, WORLD.height - 1);
  }

  function fitCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, PERF_LITE ? 1.5 : 2);
    const targetWidth = Math.max(1, Math.round(rect.width * dpr));
    const targetHeight = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      render();
    }
  }

  function ninjaNow() {
    return performance.now();
  }

  function createNinjaFighter(character, x, z) {
    return {
      character,
      x,
      y: 0,
      z,
      vx: 0,
      vz: 0,
      hp: NINJA_MAX_HP,
      maxHp: NINJA_MAX_HP,
      ult: 0,
      facing: x < 0 ? 1 : -1,
      invincible: 0,
      lastHitAt: -99999,
      hitFlash: 0,
      attackCd: 0,
      attackTimer: 0,
      attackHit: false,
      attackStep: 0,
      comboTimer: 0,
      attackDamage: 0,
      skill1Cd: 0,
      skill2Cd: 0,
      counterTimer: 0,
      buffTimer: 0,
      dashTimer: 0,
      ultTimer: 0,
      ultTicks: 0,
      ultTickTimer: 0,
      skillKind: "",
      skillTimer: 0,
      skillHit: false,
      dashVx: 0,
      dashVz: 0,
      weight: 0,
      ninjaConfig: null,
      step: Math.random() * Math.PI * 2
    };
  }

  function renderNinjaRoster() {
    if (!ninjaRosterList || !ninjaRosterDetail) {
      return;
    }
    const ids = ["jige", "dingding"];
    ninjaRosterList.innerHTML = ids.map((id) => {
      const character = CHARACTER_MAP.get(id);
      const config = NINJA_ROSTER[id];
      return `
        <button type="button" class="ninja-roster-item ${id === ninjaState.selectedId ? "is-active" : ""}" data-ninja-character="${id}">
          <img src="${character.portrait || character.sprite}" alt="${escapeHtml(character.name)}">
          <span><b>${escapeHtml(character.name)}</b><small>${escapeHtml(config.summary)}</small></span>
        </button>
      `;
    }).join("");
    const selected = CHARACTER_MAP.get(ninjaState.selectedId) || CHARACTER_MAP.get("jige");
    const config = NINJA_ROSTER[ninjaState.selectedId] || NINJA_ROSTER.jige;
    ninjaRosterDetail.innerHTML = `
      <div class="ninja-roster-art">
        <img src="${selected.portrait || selected.sprite}" alt="${escapeHtml(selected.name)}立绘">
      </div>
      <div class="ninja-roster-copy">
        <p class="eyebrow">SHINOBI · ${escapeHtml(selected.title)}</p>
        <h3>${escapeHtml(selected.name)}</h3>
        <p>${escapeHtml(config.summary)}</p>
        <div class="ninja-roster-skill">
          <b>普攻 · 五段 <em>1A → 5A</em></b>
          <p>${config.combo.map((name, index) => `${index + 1}A ${name}`).join(" · ")}</p>
        </div>
        <div class="ninja-roster-skill">
          <b>一技能 · ${escapeHtml(config.skill1.name)} <em>CD ${config.skill1.cd}s</em></b>
          <p>${escapeHtml(config.skill1.desc)}</p>
        </div>
        <div class="ninja-roster-skill">
          <b>二技能 · ${escapeHtml(config.skill2.name)} <em>CD ${config.skill2.cd}s</em></b>
          <p>${escapeHtml(config.skill2.desc)}</p>
        </div>
        <div class="ninja-roster-skill">
          <b>奥义 · ${escapeHtml(config.ultimate.name)} <em>4 点奥义</em></b>
          <p>${escapeHtml(config.ultimate.desc)}</p>
        </div>
      </div>
    `;
  }

  function selectNinjaCharacter(id) {
    if (!NINJA_ROSTER[id]) {
      return;
    }
    ninjaState.selectedId = id;
    renderNinjaRoster();
  }

  function startNinjaTraining() {
    const playerId = NINJA_ROSTER[ninjaState.selectedId] ? ninjaState.selectedId : "jige";
    const enemyId = playerId === "jige" ? "dingding" : "jige";
    const p1 = CHARACTER_MAP.get(playerId);
    const p2 = CHARACTER_MAP.get(enemyId);
    ninjaState.active = true;
    ninjaState.player = createNinjaFighter(p1, -1.2, 0.55);
    ninjaState.enemy = createNinjaFighter(p2, 0.2, -0.35);
    ninjaState.player.ninjaConfig = NINJA_ROSTER[playerId];
    ninjaState.enemy.ninjaConfig = NINJA_ROSTER[enemyId];
    ninjaState.cameraX = ninjaState.player.x;
    ninjaState.cameraTargetX = ninjaState.player.x;
    ninjaState.effects = [];
    ninjaState.ultOwner = null;
    ninjaSceneCache.ready = false;
    playBattleMusic();
    requestNinjaLandscape();
    ninjaState.keys.clear();
    ninjaState.joyX = 0;
    ninjaState.joyZ = 0;
    ninjaState.hitFlash = 0;
    ninjaState.dummyReset = 0;
    ninjaState.playerReset = 0;
    ninjaState.particles = [];
    ninjaState.notice = "";
    ninjaState.noticeTimer = 0;
    ninjaState.lastUi = 0;
    resetNinjaJoystick();
    setupNinjaHud(p1, p2);
    syncNinjaUi();
    fitNinjaCanvas();
    renderNinja();
  }

  function stopNinjaTraining() {
    ninjaState.active = false;
    ninjaState.keys.clear();
    ninjaState.joyX = 0;
    ninjaState.joyZ = 0;
    resetNinjaJoystick();
  }

  async function requestNinjaLandscape() {
    try {
      if (window.AndroidOrientation && typeof window.AndroidOrientation.setLandscape === "function") {
        window.AndroidOrientation.setLandscape(true);
      }
    } catch (error) {
      // Native bridge is optional.
    }
    if (window.innerWidth > 900) {
      return;
    }
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      if (screen.orientation && typeof screen.orientation.lock === "function") {
        await screen.orientation.lock("landscape");
      }
    } catch (error) {
      // Mobile browsers may reject fullscreen/orientation lock; the rotate hint remains.
    }
  }

  function releaseNinjaLandscape() {
    try {
      if (window.AndroidOrientation && typeof window.AndroidOrientation.setLandscape === "function") {
        window.AndroidOrientation.setLandscape(false);
      }
    } catch (error) {
      // Native bridge is optional.
    }
    try {
      if (screen.orientation && typeof screen.orientation.unlock === "function") {
        screen.orientation.unlock();
      }
    } catch (error) {
      // Ignore unsupported orientation unlock.
    }
  }

  function setupNinjaHud(p1, p2) {
    ninjaNameP1.textContent = p1.name;
    ninjaNameP2.textContent = p2.name;
    ninjaAvatarP1.src = p1.portrait || p1.sprite || "";
    ninjaAvatarP2.src = p2.portrait || p2.sprite || "";
    ninjaAvatarP1.alt = `${p1.name}头像`;
    ninjaAvatarP2.alt = `${p2.name}头像`;
    ninjaAvatarP1.style.objectPosition = p1.id === "jige" ? "73% 36%" : "center 28%";
    ninjaAvatarP2.style.objectPosition = p2.id === "rengzi" ? "33% 42%" : "center 28%";
    ninjaUltP1.innerHTML = Array.from({ length: NINJA_MAX_ULT }, () => "<i></i>").join("");
    ninjaUltP2.innerHTML = Array.from({ length: NINJA_MAX_ULT }, () => "<i></i>").join("");
    const config = ninjaState.player ? ninjaState.player.ninjaConfig : null;
    if (config) {
      ninjaSkillOneLabel.textContent = config.skill1.name;
      ninjaSkillTwoLabel.textContent = config.skill2.name;
      ninjaSkillOneBtn.title = `${config.skill1.name} · ${config.skill1.desc}`;
      ninjaSkillTwoBtn.title = `${config.skill2.name} · ${config.skill2.desc}`;
      ninjaUltBtn.title = `${config.ultimate.name} · ${config.ultimate.desc}`;
      const ultSmall = ninjaUltBtn.querySelector("small");
      if (ultSmall) {
        ultSmall.textContent = config.ultimate.name.length > 6
          ? `${config.ultimate.name.slice(0, 5)}…`
          : config.ultimate.name;
      }
    }
  }

  function syncNinjaUi() {
    if (!ninjaState.player || !ninjaState.enemy) {
      return;
    }
    const now = ninjaNow();
    const player = ninjaState.player;
    const enemy = ninjaState.enemy;
    ninjaHealthP1.style.width = `${Math.max(0, player.hp / player.maxHp) * 100}%`;
    ninjaHealthP2.style.width = `${Math.max(0, enemy.hp / enemy.maxHp) * 100}%`;
    Array.from(ninjaUltP1.children).forEach((dot, index) => {
      dot.classList.toggle("is-on", index < player.ult);
    });
    Array.from(ninjaUltP2.children).forEach((dot, index) => {
      dot.classList.toggle("is-on", index < enemy.ult);
    });
    const canSub = player.ult > 0 && now - player.lastHitAt <= 1200;
    ninjaSubBtn.disabled = !canSub;
    ninjaSubBtn.classList.toggle("is-ready", canSub);
    const config = player.ninjaConfig;
    if (config) {
      const locked = player.hp <= 0 || player.ultTimer > 0;
      const s1Ready = player.skill1Cd <= 0 && !locked;
      const s2Ready = player.skill2Cd <= 0 && !locked;
      ninjaSkillOneBtn.disabled = !s1Ready;
      ninjaSkillTwoBtn.disabled = !s2Ready;
      ninjaSkillOneBtn.classList.toggle("is-ready", s1Ready);
      ninjaSkillTwoBtn.classList.toggle("is-ready", s2Ready);
      ninjaSkillOneLabel.textContent = player.skill1Cd > 0
        ? `${player.skill1Cd.toFixed(1)}s`
        : config.skill1.name;
      ninjaSkillTwoLabel.textContent = player.skill2Cd > 0
        ? `${player.skill2Cd.toFixed(1)}s`
        : config.skill2.name;
      const ultReady = player.ult >= NINJA_MAX_ULT && !locked;
      ninjaUltBtn.disabled = !ultReady;
      ninjaUltBtn.classList.toggle("is-ready", ultReady);
      const ultSmall = ninjaUltBtn.querySelector("small");
      if (ultSmall) {
        ultSmall.textContent = player.ult >= NINJA_MAX_ULT ? "可释放" : `${player.ult}/4 奥义`;
      }
    }
  }

  function setNinjaHint(text) {
    ninjaState.notice = text;
    ninjaState.noticeTimer = 1.7;
  }

  function fitNinjaCanvas() {
    if (!ninjaCanvas) {
      return;
    }
    const rect = ninjaCanvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, PERF_LITE ? 1.5 : 2);
    const targetWidth = Math.max(1, Math.round(rect.width * dpr));
    const targetHeight = Math.max(1, Math.round(rect.height * dpr));
    if (ninjaCanvas.width !== targetWidth || ninjaCanvas.height !== targetHeight) {
      ninjaCanvas.width = targetWidth;
      ninjaCanvas.height = targetHeight;
      ninjaSceneCache.ready = false;
    }
    renderNinja();
  }

  function ninjaProject(x, z) {
    const width = ninjaProjectOverride ? ninjaProjectOverride.width : (ninjaCanvas.clientWidth || ninjaCanvas.width);
    const height = ninjaProjectOverride ? ninjaProjectOverride.height : (ninjaCanvas.clientHeight || ninjaCanvas.height);
    const unit = ninjaProjectOverride ? ninjaProjectOverride.unit : width / NINJA_VIEW_UNITS;
    const camera = ninjaProjectOverride ? ninjaProjectOverride.camera : ninjaState.cameraX;
    const depth = clamp((z + NINJA_Z_LIMIT) / (NINJA_Z_LIMIT * 2), 0, 1);
    const scale = 0.82 + depth * 0.3;
    return {
      x: width / 2 + (x - camera) * unit,
      y: height * 0.435 + depth * height * 0.415,
      scale,
      depth,
      unit
    };
  }

  function ninjaDistance(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  function requestNinjaAttack() {
    if (!ninjaState.active || !ninjaState.player || ninjaState.player.attackCd > 0 || ninjaState.player.hp <= 0) {
      return;
    }
    const player = ninjaState.player;
    player.attackStep = player.comboTimer > 0 ? (player.attackStep % 5) + 1 : 1;
    player.comboTimer = 1.05;
    const comboDamage = [0.016, 0.018, 0.02, 0.024, 0.034][player.attackStep - 1] || 0.016;
    player.attackDamage = Math.round(NINJA_MAX_HP * comboDamage * (player.buffTimer > 0 ? 1.28 : 1));
    player.attackCd = player.attackStep === 5 ? 0.58 : 0.34;
    player.attackTimer = 0.3;
    player.attackHit = false;
    player.facing = ninjaState.enemy.x >= player.x ? 1 : -1;
  }

  function resolveNinjaStrike() {
    const player = ninjaState.player;
    const enemy = ninjaState.enemy;
    if (!player || !enemy || player.attackHit) {
      return;
    }
    player.attackHit = true;
    if (ninjaDistance(player, enemy) > 1.02) {
      return;
    }
    const damage = player.attackDamage || Math.round(NINJA_MAX_HP * 0.016);
    enemy.hp = Math.max(0, enemy.hp - damage);
    enemy.hitFlash = 0.18;
    enemy.lastHitAt = ninjaNow();
    player.ult = Math.min(NINJA_MAX_ULT, player.ult + 1);
    player.weight = Math.min(100, player.weight + (player.character.id === "dingding" ? 11 : 5));
    ninjaState.hitFlash = 0.16;
    if (player.attackStep === 5) {
      enemy.x = clamp(enemy.x + player.facing * 0.34, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
      setNinjaHint(`${player.ninjaConfig.combo[4]}！`);
    }
    const p = ninjaProject(enemy.x, enemy.z);
    for (let i = 0; i < 12; i += 1) {
      ninjaState.particles.push({
        x: p.x,
        y: p.y - 18 * p.scale,
        vx: (Math.random() - 0.5) * 260,
        vy: -80 - Math.random() * 220,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: i % 2 ? "#ffe39a" : "#ff9c55"
      });
    }
    if (enemy.hp <= 0 && ninjaState.dummyReset <= 0) {
      ninjaState.dummyReset = 2;
      setNinjaHint("训练木桩已击破，2 秒后重置");
    }
    syncNinjaUi();
  }

  function gainNinjaUlt(amount = 1) {
    if (!ninjaState.player) {
      return;
    }
    ninjaState.player.ult = Math.min(NINJA_MAX_ULT, ninjaState.player.ult + amount);
  }

  function spawnNinjaExplosion(x, z, color = "#ffd178", radius = 1.1) {
    ninjaState.effects.push({ type: "explosion", x, z, life: 0.48, maxLife: 0.48, color, radius });
    const p = ninjaProject(x, z);
    for (let i = 0; i < 16; i += 1) {
      ninjaState.particles.push({
        x: p.x,
        y: p.y - 16,
        vx: (Math.random() - 0.5) * 360,
        vy: -80 - Math.random() * 260,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color: i % 2 ? color : "#fff2c9"
      });
    }
  }

  function damageNinjaEnemy(amount, label = "命中", addUlt = true) {
    const player = ninjaState.player;
    const enemy = ninjaState.enemy;
    if (!player || !enemy || enemy.hp <= 0) {
      return;
    }
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hitFlash = 0.2;
    enemy.lastHitAt = ninjaNow();
    if (addUlt) {
      gainNinjaUlt(1);
    }
    ninjaState.hitFlash = 0.18;
    spawnNinjaExplosion(enemy.x, enemy.z, player.character.color, 1.2);
    if (label) {
      setNinjaHint(label);
    }
    if (enemy.hp <= 0 && ninjaState.dummyReset <= 0) {
      ninjaState.dummyReset = 2;
      setNinjaHint("训练木桩已击破，2 秒后重置");
    }
    syncNinjaUi();
  }

  function useNinjaSkill(slot) {
    const player = ninjaState.player;
    if (!ninjaState.active || !player || player.hp <= 0 || player.ultTimer > 0) {
      return;
    }
    const config = player.ninjaConfig;
    if (slot === 1) {
      if (player.skill1Cd > 0) {
        return;
      }
      player.skill1Cd = config.skill1.cd;
      player.facing = ninjaState.enemy.x >= player.x ? 1 : -1;
      if (player.character.id === "jige") {
        player.skillKind = "suction";
        player.skillTimer = 0.86;
        player.skillHit = false;
        setNinjaHint("大鼻孔动！");
      } else {
        player.skillKind = "charge";
        player.skillTimer = 0.46;
        player.skillHit = false;
        player.dashVx = player.facing * 9;
        player.dashVz = (ninjaState.enemy.z - player.z) * 1.5;
        setNinjaHint("胃袋冲撞！");
      }
    } else if (slot === 2) {
      if (player.skill2Cd > 0) {
        return;
      }
      player.skill2Cd = config.skill2.cd;
      if (player.character.id === "jige") {
        player.counterTimer = 1.25;
        setNinjaHint("受着呗！");
      } else {
        player.buffTimer = 5;
        player.weight = 0;
        player.hp = Math.min(player.maxHp, player.hp + Math.round(NINJA_MAX_HP * 0.06));
        spawnNinjaExplosion(player.x, player.z, "#ffbd67", 1.35);
        setNinjaHint("我要减肥！强化 5 秒");
      }
    }
    syncNinjaUi();
  }

  function useNinjaUltimate() {
    const player = ninjaState.player;
    if (!ninjaState.active || !player || player.hp <= 0 || player.ult < NINJA_MAX_ULT || player.ultTimer > 0) {
      return;
    }
    player.ult = 0;
    player.ultTimer = 1.7;
    player.ultTickTimer = 0.15;
    player.ultTicks = 0;
    player.skillKind = "ult";
    player.facing = ninjaState.enemy.x >= player.x ? 1 : -1;
    setNinjaHint(`${player.ninjaConfig.ultimate.name}！`);
    syncNinjaUi();
  }

  function resolveNinjaEnemyStrike() {
    const player = ninjaState.player;
    const enemy = ninjaState.enemy;
    if (!player || !enemy || enemy.attackHit) {
      return;
    }
    enemy.attackHit = true;
    if (ninjaDistance(player, enemy) > 1.02 || player.hp <= 0) {
      return;
    }
    if (player.invincible > 0) {
      setNinjaHint("替身无敌，攻击被闪避");
      return;
    }
    if (player.counterTimer > 0) {
      player.counterTimer = 0;
      damageNinjaEnemy(Math.round(NINJA_MAX_HP * 0.07), "受着呗 · 反击");
      return;
    }
    const damage = Math.round(NINJA_MAX_HP * 0.014);
    player.hp = Math.max(0, player.hp - damage);
    player.lastHitAt = ninjaNow();
    player.hitFlash = 0.18;
    ninjaState.hitFlash = 0.12;
    const p = ninjaProject(player.x, player.z);
    for (let i = 0; i < 9; i += 1) {
      ninjaState.particles.push({
        x: p.x,
        y: p.y - 14 * p.scale,
        vx: (Math.random() - 0.5) * 220,
        vy: -60 - Math.random() * 180,
        life: 0.3 + Math.random() * 0.2,
        maxLife: 0.5,
        color: i % 2 ? "#ffb0ad" : "#ff5c68"
      });
    }
    if (player.hp <= 0 && ninjaState.playerReset <= 0) {
      ninjaState.playerReset = 1.8;
      setNinjaHint("训练角色被击倒，即将重置");
    }
    syncNinjaUi();
  }

  function requestNinjaSubstitution() {
    if (!ninjaState.active || !ninjaState.player || !ninjaState.enemy) {
      return;
    }
    const player = ninjaState.player;
    if (player.ult < 1 || ninjaNow() - player.lastHitAt > 1200) {
      return;
    }
    const enemy = ninjaState.enemy;
    const side = enemy.x >= player.x ? 1 : -1;
    player.ult -= 1;
    player.invincible = 2.5;
    player.x = clamp(enemy.x + side * 0.46, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
    player.z = clamp(enemy.z - 0.16, -NINJA_Z_LIMIT + 0.18, NINJA_Z_LIMIT - 0.18);
    player.vx = 0;
    player.vz = 0;
    player.lastHitAt = -99999;
    ninjaState.particles.push({
      x: ninjaProject(player.x, player.z).x,
      y: ninjaProject(player.x, player.z).y - 20,
      vx: 0,
      vy: -40,
      life: 0.5,
      maxLife: 0.5,
      color: "#a7e8ff"
    });
    setNinjaHint("替身术！无敌 2.5 秒");
    syncNinjaUi();
  }

  function updateNinja(delta) {
    if (!ninjaState.active || !ninjaState.player || !ninjaState.enemy) {
      return;
    }
    const dt = Math.min(delta, 0.05);
    const player = ninjaState.player;
    const enemy = ninjaState.enemy;
    let ix = (ninjaState.keys.has("d") ? 1 : 0) - (ninjaState.keys.has("a") ? 1 : 0) + ninjaState.joyX;
    let iz = (ninjaState.keys.has("s") ? 1 : 0) - (ninjaState.keys.has("w") ? 1 : 0) + ninjaState.joyZ;
    const length = Math.hypot(ix, iz);
    if (length > 1) {
      ix /= length;
      iz /= length;
    }
    const speed = NINJA_MOVE_SPEED;
    let targetVx = 0;
    let targetVz = 0;
    if (player.hp > 0 && (Math.abs(ix) > 0.04 || Math.abs(iz) > 0.04)) {
      targetVx = ix * speed;
      targetVz = iz * speed;
    }
    const inertia = 1 - Math.exp(-dt * 8.5);
    player.vx += (targetVx - player.vx) * inertia;
    player.vz += (targetVz - player.vz) * inertia;
    if (Math.abs(player.vx) < 0.01) {
      player.vx = 0;
    }
    if (Math.abs(player.vz) < 0.01) {
      player.vz = 0;
    }
    player.x = clamp(player.x + player.vx * dt, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
    player.z = clamp(player.z + player.vz * dt, -NINJA_Z_LIMIT + 0.18, NINJA_Z_LIMIT - 0.18);
    player.step += dt * (5 + Math.hypot(player.vx, player.vz));
    if (Math.abs(player.vx) > 0.12) {
      player.facing = player.vx > 0 ? 1 : -1;
    }

    const enemyDx = player.x - enemy.x;
    const enemyDz = player.z - enemy.z;
    const enemyDist = Math.hypot(enemyDx, enemyDz);
    let enemyTargetVx = 0;
    let enemyTargetVz = 0;
    if (enemy.hp > 0 && player.hp > 0 && enemyDist > 0.95) {
      enemyTargetVx = enemyDx / enemyDist * 1.25;
      enemyTargetVz = enemyDz / enemyDist * 1.25;
    }
    enemy.vx += (enemyTargetVx - enemy.vx) * inertia;
    enemy.vz += (enemyTargetVz - enemy.vz) * inertia;
    enemy.x = clamp(enemy.x + enemy.vx * dt, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
    enemy.z = clamp(enemy.z + enemy.vz * dt, -NINJA_Z_LIMIT + 0.18, NINJA_Z_LIMIT - 0.18);
    enemy.step += dt * (5 + Math.hypot(enemy.vx, enemy.vz));
    if (Math.abs(enemy.vx) > 0.08) {
      enemy.facing = enemy.vx > 0 ? 1 : -1;
    }

    const maxCamera = Math.max(0, NINJA_X_LIMIT - NINJA_VIEW_UNITS / 2);
    ninjaState.cameraTargetX = clamp(player.x, -maxCamera, maxCamera);
    const cameraSmooth = 1 - Math.exp(-dt * 5.5);
    ninjaState.cameraX += (ninjaState.cameraTargetX - ninjaState.cameraX) * cameraSmooth;
    if (player.attackCd > 0) {
      player.attackCd = Math.max(0, player.attackCd - dt);
    }
    if (player.attackTimer > 0) {
      const before = player.attackTimer;
      player.attackTimer = Math.max(0, player.attackTimer - dt);
      if (before > 0.16 && player.attackTimer <= 0.16) {
        resolveNinjaStrike();
      }
    }
    if (player.comboTimer > 0) {
      player.comboTimer = Math.max(0, player.comboTimer - dt);
      if (player.comboTimer === 0) {
        player.attackStep = 0;
      }
    }
    if (player.skill1Cd > 0) {
      player.skill1Cd = Math.max(0, player.skill1Cd - dt);
    }
    if (player.skill2Cd > 0) {
      player.skill2Cd = Math.max(0, player.skill2Cd - dt);
    }
    if (player.counterTimer > 0) {
      player.counterTimer = Math.max(0, player.counterTimer - dt);
    }
    if (player.buffTimer > 0) {
      player.buffTimer = Math.max(0, player.buffTimer - dt);
    }
    if (player.skillKind === "suction" && player.skillTimer > 0) {
      player.skillTimer = Math.max(0, player.skillTimer - dt);
      const dx = player.x - enemy.x;
      const dz = player.z - enemy.z;
      enemy.x = clamp(enemy.x + dx * dt * 2.6, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
      enemy.z = clamp(enemy.z + dz * dt * 2.6, -NINJA_Z_LIMIT + 0.18, NINJA_Z_LIMIT - 0.18);
      if (!player.skillHit && player.skillTimer <= 0.3) {
        player.skillHit = true;
        damageNinjaEnemy(Math.round(NINJA_MAX_HP * 0.052), "大鼻孔动 · 命中");
        enemy.x = clamp(enemy.x + player.facing * 0.32, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
      }
      if (player.skillTimer === 0) {
        player.skillKind = "";
      }
    }
    if (player.skillKind === "charge" && player.skillTimer > 0) {
      player.skillTimer = Math.max(0, player.skillTimer - dt);
      player.x = clamp(player.x + player.dashVx * dt, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
      player.z = clamp(player.z + player.dashVz * dt, -NINJA_Z_LIMIT + 0.18, NINJA_Z_LIMIT - 0.18);
      if (!player.skillHit && ninjaDistance(player, enemy) <= 1.25) {
        player.skillHit = true;
        damageNinjaEnemy(Math.round(NINJA_MAX_HP * 0.072), "胃袋冲撞 · 命中");
        enemy.x = clamp(enemy.x + player.facing * 0.4, -NINJA_X_LIMIT + 0.22, NINJA_X_LIMIT - 0.22);
      }
      if (player.skillTimer === 0) {
        player.skillKind = "";
        player.dashVx = 0;
        player.dashVz = 0;
      }
    }
    if (player.ultTimer > 0) {
      player.ultTimer = Math.max(0, player.ultTimer - dt);
      player.ultTickTimer -= dt;
      if (player.ultTickTimer <= 0 && player.ultTicks < 6) {
        player.ultTickTimer = 0.22;
        player.ultTicks += 1;
        damageNinjaEnemy(Math.round(NINJA_MAX_HP * 0.06), "", false);
        spawnNinjaExplosion(enemy.x, enemy.z, "#ff8d4d", 1.8);
      }
      if (player.ultTimer === 0) {
        player.skillKind = "";
        setNinjaHint("奥义结束");
      }
    }
    if (ninjaState.effects.length) {
      for (const effect of ninjaState.effects) {
        effect.life -= dt;
      }
      ninjaState.effects = ninjaState.effects.filter((effect) => effect.life > 0);
    }
    if (enemy.hp > 0 && enemy.attackCd <= 0 && player.hp > 0 && ninjaDistance(player, enemy) <= 1.05) {
      enemy.attackCd = 1.65;
      enemy.attackTimer = 0.32;
      enemy.attackHit = false;
      enemy.facing = player.x >= enemy.x ? 1 : -1;
    }
    if (enemy.attackCd > 0) {
      enemy.attackCd = Math.max(0, enemy.attackCd - dt);
    }
    if (enemy.attackTimer > 0) {
      const before = enemy.attackTimer;
      enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
      if (before > 0.16 && enemy.attackTimer <= 0.16) {
        resolveNinjaEnemyStrike();
      }
    }
    if (player.invincible > 0) {
      player.invincible = Math.max(0, player.invincible - dt);
    }
    if (player.hitFlash > 0) {
      player.hitFlash = Math.max(0, player.hitFlash - dt);
    }
    if (enemy.hitFlash > 0) {
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    }
    if (ninjaState.hitFlash > 0) {
      ninjaState.hitFlash = Math.max(0, ninjaState.hitFlash - dt);
    }
    if (ninjaState.dummyReset > 0) {
      ninjaState.dummyReset = Math.max(0, ninjaState.dummyReset - dt);
      if (ninjaState.dummyReset === 0) {
        enemy.hp = enemy.maxHp;
        enemy.hitFlash = 0.25;
        enemy.attackCd = 0;
        setNinjaHint("训练木桩已重置");
        syncNinjaUi();
      }
    }
    if (ninjaState.playerReset > 0) {
      ninjaState.playerReset = Math.max(0, ninjaState.playerReset - dt);
      if (ninjaState.playerReset === 0) {
        player.hp = player.maxHp;
        player.x = -1.2;
        player.z = 0.55;
        player.vx = 0;
        player.vz = 0;
        player.invincible = 0;
        player.hitFlash = 0.25;
        setNinjaHint("训练角色已重置");
        syncNinjaUi();
      }
    } else if (player.hp <= 0) {
      ninjaState.playerReset = 1.8;
      setNinjaHint("训练角色被击倒，即将重置");
    }
    for (const particle of ninjaState.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 520 * dt;
      particle.life -= dt;
    }
    ninjaState.particles = ninjaState.particles.filter((particle) => particle.life > 0);
    if (ninjaState.noticeTimer > 0) {
      ninjaState.noticeTimer = Math.max(0, ninjaState.noticeTimer - dt);
    }
    const now = ninjaNow();
    if (now - ninjaState.lastUi > 100) {
      ninjaState.lastUi = now;
      syncNinjaUi();
    }
  }

  function drawNinjaArena(width, height, targetCtx = ninjaCtx) {
    const ctx2 = targetCtx;
    const unit = ninjaProjectOverride ? ninjaProjectOverride.unit : width / NINJA_VIEW_UNITS;
    const cam = ninjaProjectOverride ? ninjaProjectOverride.camera : ninjaState.cameraX;
    const horizon = height * 0.4;
    const sky = ctx2.createLinearGradient(0, 0, 0, horizon + height * 0.06);
    sky.addColorStop(0, "#080b18");
    sky.addColorStop(0.55, "#17233b");
    sky.addColorStop(1, "#26364f");
    ctx2.fillStyle = sky;
    ctx2.fillRect(0, 0, width, height);

    const bgShift = -cam * unit * 0.34;
    const bgUnit = unit * 0.64;
    ctx2.save();
    ctx2.translate(bgShift, 0);

    // Distant seating and arena frame.
    ctx2.fillStyle = "#10192b";
    ctx2.fillRect(-width, horizon - height * 0.23, width * 3, height * 0.23);
    for (let row = 0; row < 5; row += 1) {
      const y = horizon - height * 0.23 + row * height * 0.038;
      ctx2.fillStyle = row % 2 ? "rgba(32, 51, 80, 0.7)" : "rgba(22, 37, 62, 0.8)";
      ctx2.fillRect(-width, y, width * 3, height * 0.035);
      ctx2.fillStyle = "rgba(127, 198, 255, 0.16)";
      for (let dot = -width; dot < width * 2; dot += 35) {
        ctx2.beginPath();
        ctx2.arc(dot, y + height * 0.018, 1.4, 0, Math.PI * 2);
        ctx2.fill();
      }
    }

    // Columns / light pylons along the back wall.
    for (let i = -4; i <= 4; i += 1) {
      const x = width * 0.5 + (i * 1.15 - cam * 0.34) * bgUnit;
      ctx2.fillStyle = i % 2 ? "#141d30" : "#0f1728";
      ctx2.fillRect(x - 9, horizon - height * 0.2, 18, height * 0.2);
      ctx2.fillStyle = "rgba(114, 204, 255, 0.22)";
      ctx2.fillRect(x - 9, horizon - height * 0.2, 18, 2);
    }

    // Big arena screens / banners.
    const screenX = width * 0.5 + (-1.9 - cam * 0.34) * bgUnit;
    ctx2.save();
    ctx2.translate(screenX, horizon - height * 0.255);
    ctx2.fillStyle = "#f0a72b";
    ctx2.fillRect(-width * 0.19, 0, width * 0.38, height * 0.16);
    ctx2.fillStyle = "rgba(255, 84, 30, 0.76)";
    ctx2.fillRect(-width * 0.18, height * 0.014, width * 0.17, height * 0.12);
    ctx2.fillStyle = "rgba(30, 32, 50, 0.82)";
    ctx2.fillRect(width * 0.015, height * 0.015, width * 0.14, height * 0.12);
    ctx2.fillStyle = "rgba(255, 236, 167, 0.8)";
    ctx2.font = `900 ${Math.round(height * 0.065)}px "Microsoft YaHei", sans-serif`;
    ctx2.textAlign = "center";
    ctx2.fillText("忍 界 大 会", 0, height * 0.095);
    ctx2.fillStyle = "rgba(5, 9, 16, 0.9)";
    ctx2.fillRect(-width * 0.19, height * 0.16, width * 0.38, 5);
    ctx2.restore();

    const statueX = width * 0.5 + (2.25 - cam * 0.34) * bgUnit;
    ctx2.save();
    ctx2.translate(statueX, horizon - height * 0.03);
    ctx2.fillStyle = "#201c2c";
    ctx2.fillRect(-height * 0.035, -height * 0.22, height * 0.07, height * 0.22);
    ctx2.beginPath();
    ctx2.arc(0, -height * 0.22, height * 0.055, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = "rgba(255, 177, 91, 0.18)";
    ctx2.beginPath();
    ctx2.arc(0, -height * 0.245, height * 0.012, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
    ctx2.restore();

    // Arena back wall, the same blue trim visible in the reference.
    const farLeft = ninjaProject(-NINJA_X_LIMIT, -NINJA_Z_LIMIT);
    const farRight = ninjaProject(NINJA_X_LIMIT, -NINJA_Z_LIMIT);
    ctx2.fillStyle = "#10182a";
    ctx2.fillRect(0, farLeft.y - height * 0.065, width, height * 0.07);
    const wallGradient = ctx2.createLinearGradient(0, farLeft.y - height * 0.06, 0, farLeft.y + 4);
    wallGradient.addColorStop(0, "#243652");
    wallGradient.addColorStop(1, "#13243b");
    ctx2.fillStyle = wallGradient;
    ctx2.fillRect(0, farLeft.y - height * 0.058, width, height * 0.06);
    ctx2.strokeStyle = "rgba(95, 217, 255, 0.82)";
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(0, farLeft.y - height * 0.004);
    ctx2.lineTo(width, farLeft.y - height * 0.004);
    ctx2.stroke();

    // Long floor, clipped to its perspective quad.
    const nearLeft = ninjaProject(-NINJA_X_LIMIT, NINJA_Z_LIMIT);
    const nearRight = ninjaProject(NINJA_X_LIMIT, NINJA_Z_LIMIT);
    ctx2.save();
    ctx2.beginPath();
    ctx2.moveTo(farLeft.x, farLeft.y);
    ctx2.lineTo(farRight.x, farRight.y);
    ctx2.lineTo(nearRight.x, nearRight.y);
    ctx2.lineTo(nearLeft.x, nearLeft.y);
    ctx2.closePath();
    ctx2.clip();

    const floor = ctx2.createLinearGradient(0, farLeft.y, 0, nearLeft.y);
    floor.addColorStop(0, "#bcb08d");
    floor.addColorStop(0.5, "#d8c9a2");
    floor.addColorStop(1, "#c2b08a");
    ctx2.fillStyle = floor;
    ctx2.fillRect(0, farLeft.y, width, height);

    // Body-unit tile grid: X 10 body lengths, Z 4 body lengths.
    ctx2.lineWidth = 1;
    for (let x = -NINJA_X_LIMIT; x <= NINJA_X_LIMIT; x += 0.5) {
      const a = ninjaProject(x, -NINJA_Z_LIMIT);
      const b = ninjaProject(x, NINJA_Z_LIMIT);
      ctx2.strokeStyle = Math.abs(x % 1) < 0.01
        ? "rgba(87, 75, 54, 0.2)"
        : "rgba(87, 75, 54, 0.08)";
      ctx2.beginPath();
      ctx2.moveTo(a.x, a.y);
      ctx2.lineTo(b.x, b.y);
      ctx2.stroke();
    }
    for (let z = -NINJA_Z_LIMIT; z <= NINJA_Z_LIMIT; z += 0.5) {
      const a = ninjaProject(-NINJA_X_LIMIT, z);
      const b = ninjaProject(NINJA_X_LIMIT, z);
      ctx2.strokeStyle = Math.abs(z % 1) < 0.01
        ? "rgba(87, 75, 54, 0.2)"
        : "rgba(87, 75, 54, 0.08)";
      ctx2.beginPath();
      ctx2.moveTo(a.x, a.y);
      ctx2.lineTo(b.x, b.y);
      ctx2.stroke();
    }

    // Large arena circle markings repeat along the long floor.
    for (const ringX of [-3.4, 0, 3.4]) {
      const center = ninjaProject(ringX, 0);
      ctx2.save();
      ctx2.translate(center.x, center.y);
      ctx2.scale(1, 0.34);
      for (let ring = 0; ring < 3; ring += 1) {
        ctx2.beginPath();
        ctx2.arc(0, 0, unit * (1.2 - ring * 0.33), 0, Math.PI * 2);
        ctx2.strokeStyle = ring === 0
          ? "rgba(111, 92, 61, 0.28)"
          : "rgba(255, 248, 218, 0.34)";
        ctx2.lineWidth = ring === 0 ? 2 : 1.2;
        ctx2.stroke();
      }
      ctx2.restore();
    }

    // Side rails make the long floor read as a 3D box.
    for (const side of [-NINJA_X_LIMIT, NINJA_X_LIMIT]) {
      const far = ninjaProject(side, -NINJA_Z_LIMIT);
      const near = ninjaProject(side, NINJA_Z_LIMIT);
      ctx2.strokeStyle = "rgba(38, 31, 24, 0.72)";
      ctx2.lineWidth = 5;
      ctx2.beginPath();
      ctx2.moveTo(far.x, far.y);
      ctx2.lineTo(near.x, near.y);
      ctx2.stroke();
      ctx2.strokeStyle = "rgba(98, 213, 255, 0.24)";
      ctx2.lineWidth = 1;
      ctx2.stroke();
    }

    ctx2.strokeStyle = "rgba(70, 58, 42, 0.42)";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    ctx2.moveTo(nearLeft.x, nearLeft.y);
    ctx2.lineTo(nearRight.x, nearRight.y);
    ctx2.stroke();
    ctx2.restore();

    // Continue the stone floor to the bottom edge instead of leaving a blue void.
    const apron = ctx2.createLinearGradient(0, nearLeft.y, 0, height);
    apron.addColorStop(0, "#9f8c69");
    apron.addColorStop(0.28, "#6c604c");
    apron.addColorStop(1, "#282a31");
    ctx2.fillStyle = apron;
    ctx2.fillRect(0, nearLeft.y, width, height - nearLeft.y);
    ctx2.strokeStyle = "rgba(48, 40, 31, 0.78)";
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(0, nearLeft.y);
    ctx2.lineTo(width, nearLeft.y);
    ctx2.stroke();
  }

  function buildNinjaSceneCache() {
    const width = ninjaCanvas.clientWidth;
    const height = ninjaCanvas.clientHeight;
    if (width < 1 || height < 1) {
      return;
    }
    if (!ninjaSceneCache.canvas) {
      ninjaSceneCache.canvas = document.createElement("canvas");
      ninjaSceneCache.ctx = ninjaSceneCache.canvas.getContext("2d", { alpha: false });
    }
    const unit = width / NINJA_VIEW_UNITS;
    const pad = Math.ceil((NINJA_X_LIMIT - NINJA_VIEW_UNITS / 2) * unit + unit * 0.9);
    const cacheWidth = Math.ceil(width + pad * 2);
    ninjaSceneCache.canvas.width = cacheWidth;
    ninjaSceneCache.canvas.height = height;
    ninjaSceneCache.width = cacheWidth;
    ninjaSceneCache.height = height;
    ninjaSceneCache.ctx.setTransform(1, 0, 0, 1, 0, 0);
    ninjaSceneCache.ctx.clearRect(0, 0, cacheWidth, height);
    ninjaProjectOverride = { width: cacheWidth, height, unit, camera: 0 };
    drawNinjaArena(cacheWidth, height, ninjaSceneCache.ctx);
    ninjaProjectOverride = null;
    ninjaSceneCache.ready = true;
  }

  function drawNinjaFighter(fighter, isPlayer) {
    const ctx2 = ninjaCtx;
    const p = ninjaProject(fighter.x, fighter.z);
    const radius = 0.31 * p.unit * p.scale;
    const character = fighter.character;
    const bob = Math.sin(fighter.step) * 2.2;
    const hover = isPlayer ? bob : Math.sin(fighter.step * 0.7) * 1.4;
    const alpha = fighter.invincible > 0 ? 0.42 + Math.sin(ninjaNow() / 80) * 0.12 : 1;
    const x = p.x;
    const y = p.y - radius * 0.42 - hover;
    const ringColor = isPlayer ? "rgba(76, 213, 255, 0.92)" : "rgba(255, 106, 91, 0.9)";

    // Ground ring under the fighter: blue for the controlled player, red for the dummy.
    ctx2.save();
    ctx2.globalAlpha = fighter.invincible > 0 ? 0.34 : 0.78;
    ctx2.strokeStyle = ringColor;
    ctx2.lineWidth = Math.max(2, radius * 0.1);
    ctx2.shadowColor = PERF_LITE ? "transparent" : ringColor;
    ctx2.shadowBlur = PERF_LITE ? 0 : radius * 0.85;
    ctx2.beginPath();
    ctx2.ellipse(p.x, p.y + radius * 0.52, radius * 1.28, radius * 0.4, 0, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.globalAlpha *= 0.42;
    ctx2.lineWidth = Math.max(1, radius * 0.035);
    ctx2.beginPath();
    ctx2.ellipse(p.x, p.y + radius * 0.52, radius * 1.62, radius * 0.5, 0, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.restore();

    ctx2.save();
    ctx2.globalAlpha = 0.42;
    ctx2.fillStyle = "rgba(4, 6, 10, 0.75)";
    ctx2.beginPath();
    ctx2.ellipse(p.x, p.y + radius * 0.55, radius * 0.95, radius * 0.3, 0, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();

    ctx2.save();
    ctx2.globalAlpha = alpha;
    if (fighter.invincible > 0) {
      ctx2.shadowColor = PERF_LITE ? "transparent" : "#9ceaff";
      ctx2.shadowBlur = PERF_LITE ? 0 : 22;
    } else {
      ctx2.shadowColor = PERF_LITE ? "transparent" : character.glow;
      ctx2.shadowBlur = PERF_LITE ? 0 : (isPlayer ? 18 : 10);
    }
    const body = ctx2.createRadialGradient(
      x - radius * 0.36,
      y - radius * 0.42,
      radius * 0.08,
      x,
      y,
      radius
    );
    body.addColorStop(0, character.light);
    body.addColorStop(0.38, character.color);
    body.addColorStop(1, character.dark);
    ctx2.beginPath();
    ctx2.arc(x, y, radius, 0, Math.PI * 2);
    ctx2.fillStyle = body;
    ctx2.fill();
    ctx2.lineWidth = 1.5;
    ctx2.strokeStyle = fighter.hitFlash > 0 ? "#fff4de" : "rgba(255, 255, 255, 0.3)";
    ctx2.stroke();
    ctx2.restore();

    const eyeOffset = radius * 0.27;
    const eyeY = y - radius * 0.08;
    ctx2.save();
    ctx2.globalAlpha = alpha;
    ctx2.fillStyle = "#08101b";
    ctx2.beginPath();
    ctx2.arc(x + eyeOffset * fighter.facing, eyeY, radius * 0.105, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(x + eyeOffset * fighter.facing * 0.35, eyeY - radius * 0.02, radius * 0.08, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.strokeStyle = "rgba(7, 12, 20, 0.75)";
    ctx2.lineWidth = Math.max(1, radius * 0.07);
    ctx2.beginPath();
    ctx2.arc(x, y + radius * 0.22, radius * 0.34, 0.2, Math.PI - 0.2);
    ctx2.stroke();
    ctx2.restore();

    if (fighter.counterTimer > 0) {
      ctx2.save();
      ctx2.globalAlpha = 0.5 + Math.sin(ninjaNow() / 90) * 0.2;
      ctx2.strokeStyle = "#ffe5ad";
      ctx2.lineWidth = Math.max(2, radius * 0.08);
      ctx2.beginPath();
      ctx2.arc(x, y, radius * 1.35, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.restore();
    }

    if (isPlayer && fighter.skillKind === "suction" && fighter.skillTimer > 0) {
      ctx2.save();
      const reach = radius * 3.8;
      const gradient = ctx2.createLinearGradient(x, y, x + reach * fighter.facing, y);
      gradient.addColorStop(0, "rgba(255, 222, 150, 0.36)");
      gradient.addColorStop(1, "rgba(255, 222, 150, 0)");
      ctx2.fillStyle = gradient;
      ctx2.beginPath();
      ctx2.moveTo(x + radius * 0.4, y - radius * 0.5);
      ctx2.lineTo(x + reach * fighter.facing, y - radius * 0.9);
      ctx2.lineTo(x + reach * fighter.facing, y + radius * 0.9);
      ctx2.lineTo(x + radius * 0.4, y + radius * 0.5);
      ctx2.closePath();
      ctx2.fill();
      ctx2.restore();
    }

    if (isPlayer && fighter.skillKind === "charge" && fighter.skillTimer > 0) {
      ctx2.save();
      ctx2.globalAlpha = 0.42;
      ctx2.fillStyle = fighter.character.color;
      for (let i = 1; i <= 4; i += 1) {
        ctx2.beginPath();
        ctx2.arc(x - fighter.facing * radius * i * 0.7, y, radius * (0.7 - i * 0.1), 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.restore();
    }

    if (fighter.attackTimer > 0) {
      const progress = 1 - fighter.attackTimer / 0.3;
      const reach = fighter.attackHit ? 1 : Math.min(1, progress * 1.5);
      ctx2.save();
      ctx2.globalAlpha = 0.5 + Math.sin(progress * Math.PI) * 0.4;
      ctx2.strokeStyle = isPlayer ? "rgba(255, 222, 142, 0.9)" : "rgba(255, 126, 146, 0.85)";
      ctx2.lineWidth = Math.max(3, radius * 0.18);
      ctx2.beginPath();
      ctx2.arc(
        x,
        y,
        radius * (1.05 + reach * 0.42),
        -0.9 * fighter.facing,
        0.9 * fighter.facing,
        fighter.facing < 0
      );
      ctx2.stroke();
      ctx2.restore();
    }

    if (fighter.hitFlash > 0) {
      ctx2.save();
      ctx2.globalAlpha = fighter.hitFlash / 0.18 * 0.7;
      ctx2.strokeStyle = "#fff4d1";
      ctx2.lineWidth = 2;
      ctx2.beginPath();
      ctx2.arc(x, y, radius * 1.12, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.restore();
    }
  }

  function renderNinja() {
    if (!ninjaCanvas || !ninjaState.active) {
      return;
    }
    const width = ninjaCanvas.clientWidth;
    const height = ninjaCanvas.clientHeight;
    if (width < 1 || height < 1) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, PERF_LITE ? 1.5 : 2);
    ninjaCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ninjaCtx.clearRect(0, 0, width, height);
    if (PERF_LITE) {
      if (!ninjaSceneCache.ready) {
        buildNinjaSceneCache();
      }
      if (ninjaSceneCache.canvas) {
        const unit = width / NINJA_VIEW_UNITS;
        const offsetX = width / 2 - ninjaState.cameraX * unit - ninjaSceneCache.width / 2;
        ninjaCtx.drawImage(
          ninjaSceneCache.canvas,
          offsetX,
          0,
          ninjaSceneCache.width,
          height
        );
      } else {
        drawNinjaArena(width, height);
      }
    } else {
      drawNinjaArena(width, height);
    }

    const fighters = [ninjaState.enemy, ninjaState.player]
      .filter(Boolean)
      .sort((a, b) => a.z - b.z);
    for (const fighter of fighters) {
      drawNinjaFighter(fighter, fighter === ninjaState.player);
    }

    for (const effect of ninjaState.effects) {
      const p = ninjaProject(effect.x, effect.z);
      const progress = 1 - effect.life / effect.maxLife;
      const radius = p.unit * effect.radius * (0.4 + progress * 0.75);
      ninjaCtx.save();
      ninjaCtx.globalAlpha = (1 - progress) * 0.8;
      ninjaCtx.strokeStyle = effect.color;
      ninjaCtx.lineWidth = 3;
      ninjaCtx.beginPath();
      ninjaCtx.ellipse(p.x, p.y, radius, radius * 0.36, 0, 0, Math.PI * 2);
      ninjaCtx.stroke();
      ninjaCtx.globalAlpha = (1 - progress) * 0.18;
      ninjaCtx.fillStyle = effect.color;
      ninjaCtx.beginPath();
      ninjaCtx.ellipse(p.x, p.y, radius, radius * 0.36, 0, 0, Math.PI * 2);
      ninjaCtx.fill();
      ninjaCtx.restore();
    }

    for (const particle of ninjaState.particles) {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      ninjaCtx.save();
      ninjaCtx.globalAlpha = alpha;
      ninjaCtx.fillStyle = particle.color;
      ninjaCtx.beginPath();
      ninjaCtx.arc(particle.x, particle.y, 2.4 + (1 - alpha) * 3, 0, Math.PI * 2);
      ninjaCtx.fill();
      ninjaCtx.restore();
    }

    if (ninjaState.hitFlash > 0) {
      ninjaCtx.save();
      ninjaCtx.globalAlpha = ninjaState.hitFlash / 0.16 * 0.14;
      ninjaCtx.fillStyle = "#ffe5af";
      ninjaCtx.fillRect(0, 0, width, height);
      ninjaCtx.restore();
    }

    const activePlayer = ninjaState.player;
    if (activePlayer && activePlayer.ultTimer > 0) {
      ninjaCtx.save();
      ninjaCtx.globalAlpha = 0.1 + Math.sin(ninjaNow() / 70) * 0.03;
      ninjaCtx.fillStyle = activePlayer.character.color;
      ninjaCtx.fillRect(0, 0, width, height);
      ninjaCtx.restore();
    }

    if (ninjaState.notice && ninjaState.noticeTimer > 0) {
      ninjaCtx.save();
      ninjaCtx.globalAlpha = Math.min(1, ninjaState.noticeTimer * 2);
      ninjaCtx.font = `800 ${Math.max(11, Math.min(16, width / 48))}px "Microsoft YaHei", "PingFang SC", sans-serif`;
      ninjaCtx.textAlign = "center";
      ninjaCtx.fillStyle = "rgba(255, 239, 192, 0.9)";
      ninjaCtx.fillText(ninjaState.notice, width / 2, height * 0.17);
      ninjaCtx.restore();
    }
  }

  function resetNinjaJoystick() {
    if (ninjaJoystickKnob) {
      ninjaJoystickKnob.style.transform = "translate(-50%, -50%)";
    }
  }

  function updateNinjaJoystick(event) {
    if (!ninjaJoystick) {
      return;
    }
    const rect = ninjaJoystick.getBoundingClientRect();
    const radius = rect.width / 2;
    let dx = event.clientX - (rect.left + radius);
    let dy = event.clientY - (rect.top + radius);
    const distance = Math.hypot(dx, dy);
    const max = radius * 0.58;
    if (distance > max) {
      dx = dx / distance * max;
      dy = dy / distance * max;
    }
    ninjaState.joyX = dx / max;
    ninjaState.joyZ = dy / max;
    ninjaJoystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  function battleTitleText() {
    if (game.mode === "boss") {
      return `${bossState.count} 人 VS 蒋王博士`;
    }
    if (game.mode === "tower") {
      return game.towerBoss ? `爬塔 · 第 ${game.towerFloor} 层 BOSS` : `爬塔 · 第 ${game.towerFloor} 层`;
    }
    if (game.mode === "multi") {
      return "红队 VS 蓝队";
    }
    const red = game.fighters.find((fighter) => fighter.teamId === "red") || game.fighters[0];
    const blue = game.fighters.find((fighter) => fighter.teamId === "blue") || game.fighters[1];
    if (!red || !blue) {
      return "G304 大乱斗";
    }
    return `${red.char.name} VS ${blue.char.name}`;
  }

  function bossStarsForTime(elapsed) {
    if (elapsed <= 120) {
      return 3;
    }
    if (elapsed <= 150) {
      return 2;
    }
    if (elapsed <= 210) {
      return 1;
    }
    return 0;
  }

  function updateBossHud() {
    if (!bossHud) {
      return;
    }
    const isBoss = activeScreen === "battle"
      && game.mode === "boss"
      && game.boss
      && !(game.bossIntro && game.bossIntro.active)
      && !(game.bossVictory && game.bossVictory.active);
    bossHud.hidden = !isBoss;
    if (!isBoss) {
      return;
    }
    const hp = Math.max(0, Math.ceil(game.boss.fighter.hp));
    const max = Math.max(1, game.boss.maxHp);
    if (bossHudHpText) {
      bossHudHpText.textContent = `${hp} / ${max}`;
    }
    if (bossHudFill) {
      bossHudFill.style.width = `${clamp(hp / max, 0, 1) * 100}%`;
    }
    if (bossHudStars) {
      const stars = bossStarsForTime(game.elapsed);
      bossHudStars.innerHTML = [0, 1, 2]
        .map((index) => `<span class="star${index < stars ? " is-on" : ""}">★</span>`)
        .join("");
      bossHudStars.setAttribute("aria-label", `${stars} 星`);
    }
  }

  function updateHudText() {
    timeText.textContent = formatTime(game.elapsed);
    battleTitle.textContent = battleTitleText();
    const remaining = Math.max(0, battleTimeLimit() - game.elapsed);
    battleCountdown.textContent = game.over
      ? "对局结束"
      : game.mode === "boss"
        ? "首领战 · 不限时"
        : `剩余 ${formatTime(remaining)}`;
    if (battleRules) {
      battleRules.textContent = game.mode === "tower"
        ? `击败全部敌人 · 每 5 层 BOSS · 失败结束挑战`
        : game.mode === "boss"
          ? `1–4 人合力 · 蒋王博士 · 三阶段 · 击败即胜利`
          : `自动施法 · 技能冷却 · ${battleTimeLimit()}秒按血量判胜`;
    }
    fpsText.textContent = `${Math.round(game.fps)} FPS`;
    updateTowerStatsPanel();
    updateBossHud();
  }

  function updateTowerStatsPanel() {
    if (!towerStatsPanel) {
      return;
    }
    const fighter = game.fighters.find((item) => item.teamId === "red" && item.hp > 0) || game.fighters[0];
    const show = game.mode === "tower" && fighter && activeScreen === "battle";
    towerStatsPanel.hidden = !show;
    if (!show) {
      return;
    }
    const stats = [
      ["生命", `${Math.ceil(fighter.hp)} / ${fighter.maxHp}`],
      ["移速", `${Math.round(Math.hypot(fighter.vx, fighter.vy))} px/s`],
      ["主动", `${fighter.char.active.name} · ${fighter.skillCooldown.toFixed(1)}s`],
      ["被动", fighter.char.passive ? `${fighter.char.passive.name} · ${Math.max(0, fighter.passiveCooldown).toFixed(1)}s` : "无"],
      ["加成生命", `+${Math.round(towerState.buffs.hp)}`],
      ["冷却", `-${Math.round(towerState.buffs.cdPercent * 100)}% / -${towerState.buffs.cdFlat.toFixed(1)}s`],
      ["持续", `+${Math.round(towerState.buffs.duration * 100)}%`],
      ["速度加成", `+${Math.round(towerState.buffs.speed * 100)}%`]
    ];
    towerStatsPanel.innerHTML = stats.map(([label, value]) => `<span>${label}<b>${escapeHtml(value)}</b></span>`).join("");
  }

  function updateHud(now) {
    if (now - lastHudUpdate < 120) {
      return;
    }
    lastHudUpdate = now;
    updateHudText();
    updateBattleHud();
  }

  let frameErrorAt = 0;

  function frame(now) {
    try {
      const frameDelta = Math.min((now - lastFrame) / 1000, MAX_FRAME_DELTA);
      lastFrame = now;

      if (activeScreen !== "battle") {
        accumulator = 0;
        if (activeScreen === "ninja") {
          updateNinja(frameDelta);
          renderNinja();
        }
        return;
      }

      if (game.preludeActive) {
        updateBattleCamera(frameDelta);
        if (game.bossIntro && game.bossIntro.active) {
          updateBossIntro(frameDelta);
        }
        render();
        updateHud(now);
        return;
      }

      if (frameDelta > 0) {
        const instantFps = 1 / frameDelta;
        game.fps = game.fps === 0 ? instantFps : game.fps * 0.9 + instantFps * 0.1;
      }

      if (!game.paused) {
        accumulator += frameDelta * clamp(Number(game.speed) || 1, 0.5, 2);
        let steps = 0;
        while (accumulator >= FIXED_STEP && steps < 14) {
          update(FIXED_STEP);
          accumulator -= FIXED_STEP;
          steps += 1;
        }
        if (steps === 14) {
          accumulator = 0;
        }
      } else {
        accumulator = 0;
      }

      render();
      updateHud(now);
    } catch (error) {
      const nowMs = performance.now();
      if (nowMs - frameErrorAt > 4000) {
        frameErrorAt = nowMs;
        console.error("G304 frame error", error);
      }
    } finally {
      // Keep the render loop alive even if one frame hits a transient error.
      requestAnimationFrame(frame);
    }
  }

  function loadSprites() {
    return Promise.all(Array.from(CHARACTER_MAP.values()).map((character) => new Promise((resolve) => {
      const src = character.sprite || character.portrait;
      if (!src) {
        resolve();
        return;
      }
      const image = new Image();
      image.onload = () => {
        spriteImages.set(character.id, image);
        const maxWidth = character.id === "boss_jiang" ? 130 : 120;
        const maxHeight = character.id === "boss_jiang" ? 120 : 96;
        const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
        const width = Math.max(1, Math.round(image.naturalWidth * scale * 2));
        const height = Math.max(1, Math.round(image.naturalHeight * scale * 2));
        const buffer = document.createElement("canvas");
        buffer.width = width;
        buffer.height = height;
        const bufferContext = buffer.getContext("2d");
        bufferContext.imageSmoothingEnabled = true;
        bufferContext.imageSmoothingQuality = "high";
        bufferContext.drawImage(image, 0, 0, width, height);
        spriteCanvases.set(character.id, buffer);
        resolve();
      };
      image.onerror = () => {
        console.warn(`Failed to load character image: ${src}`);
        resolve();
      };
      image.src = src;
    }))).then(() => {
      spritesReady = true;
      if (activeScreen === "battle") {
        render();
      }
    });
  }

  function openExitModal() {
    exitModal.classList.add("is-open");
    exitModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    cancelExitBtn.focus();
  }

  function closeExitModal() {
    exitModal.classList.remove("is-open");
    exitModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (activeScreen === "menu") {
      exitButton.focus({ preventScroll: true });
    }
  }

  function confirmExit() {
    closeExitModal();
    try {
      window.close();
    } catch (error) {
      // Browsers usually block script closing a tab.
    }
    window.setTimeout(() => {
      if (!window.closed) {
        showScreen("exit");
      }
    }, 80);
  }

  function openTowerExitModal() {
    if (!towerExitModal || activeScreen !== "battle" || game.mode !== "tower") {
      return;
    }
    saveTowerRun();
    towerExitModal.dataset.resumePaused = game.paused ? "1" : "0";
    game.paused = true;
    updateStatus();
    towerExitModal.classList.add("is-open");
    towerExitModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    towerExitCancelBtn.focus({ preventScroll: true });
  }

  function closeTowerExitModal(resume = true) {
    if (!towerExitModal.classList.contains("is-open")) {
      return;
    }
    const wasPaused = towerExitModal.dataset.resumePaused === "1";
    towerExitModal.classList.remove("is-open");
    towerExitModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (resume && activeScreen === "battle" && game.mode === "tower" && towerState.runActive) {
      game.paused = wasPaused;
      updateStatus();
    }
  }

  function confirmTowerExit() {
    closeTowerExitModal(false);
    saveTowerRun();
    towerState.runActive = false;
    game.paused = false;
    cancelBattleTransition();
    showScreen("tower");
  }

  function handleBack() {
    if (!introComplete) {
      return true;
    }
    if (infoModal.classList.contains("is-open")) {
      closeInfoModal();
      return true;
    }
    if (towerExitModal.classList.contains("is-open")) {
      closeTowerExitModal(true);
      return true;
    }
    if (modeModal.classList.contains("is-open")) {
      closeModeModal();
      return true;
    }
    if (exitModal.classList.contains("is-open")) {
      closeExitModal();
      return true;
    }
    if (battleResult.classList.contains("is-open")) {
      hideBattleResult();
      showScreen("select");
      return true;
    }
    if (activeScreen === "battle-setup") {
      cancelBattleTransition();
      showScreen(game.mode === "multi" ? "multi-select" : "select");
      return true;
    }
    if (activeScreen === "battle") {
      if (game.mode === "tower") {
        openTowerExitModal();
        return true;
      }
      cancelBattleTransition();
      showScreen("select");
      return true;
    }
    if (activeScreen === "tower-select") {
      showScreen("tower");
      return true;
    }
    if (activeScreen === "tower-path") {
      return true;
    }
    if (activeScreen === "tower-upgrade") {
      return true;
    }
    if (activeScreen === "tower-result") {
      showScreen("tower");
      return true;
    }
    if (activeScreen === "select") {
      showScreen("brawl-type");
      return true;
    }
    if (activeScreen === "brawl-type") {
      showScreen("modes");
      return true;
    }
    if (activeScreen === "multi-select") {
      showScreen("brawl-type");
      return true;
    }
    if (activeScreen !== "menu" && activeScreen !== "exit") {
      showScreen("menu");
      return true;
    }
    return false;
  }

  introOverlay.addEventListener("pointerdown", () => {
    handleIntroStart();
  });

  document.addEventListener("pointerdown", () => {
    startAudio();
  });

  window.addEventListener("beforeunload", () => {
    if (towerState.runActive) {
      saveTowerRun();
    }
  });

  towerStartBtn.addEventListener("click", () => {
    if (towerState.savedRun) {
      resumeTowerRun();
    } else {
      showScreen("tower-select");
    }
  });

  towerResetBtn.addEventListener("click", () => {
    clearTowerRunSave();
    towerState.runActive = false;
    towerState.enemies = [];
    resetTowerBuffs();
    clearTowerPathTimers();
    renderTowerHub();
    showToast("已放弃保存的爬塔进度");
  });

  towerExitCancelBtn.addEventListener("click", () => {
    closeTowerExitModal(true);
  });

  towerExitConfirmBtn.addEventListener("click", confirmTowerExit);

  towerExitModal.addEventListener("click", (event) => {
    if (event.target === towerExitModal) {
      closeTowerExitModal(true);
    }
  });

  towerRoster.addEventListener("click", (event) => {
    const card = event.target.closest("[data-tower-character]");
    if (!card) {
      return;
    }
    selectTowerCharacter(card.dataset.towerCharacter);
  });

  towerSelectedStartBtn.addEventListener("click", beginTowerCharacterEnter);

  towerUpgradeCards.addEventListener("click", (event) => {
    const card = event.target.closest("[data-tower-upgrade]");
    if (!card) {
      return;
    }
    applyTowerUpgrade(card.dataset.towerUpgrade);
  });

  towerAgainBtn.addEventListener("click", () => {
    towerState.runActive = false;
    showScreen("tower-select");
  });

  towerReturnBtn.addEventListener("click", () => {
    showScreen("tower");
  });

  modeGrid.addEventListener("click", (event) => {
    const card = event.target.closest("[data-mode]");
    if (!card) {
      return;
    }

    const mode = card.dataset.mode;
    if (mode === "brawl") {
      showScreen("brawl-type");
      return;
    }
    if (mode === "ninja") {
      showScreen("ninja-hub");
      return;
    }
    if (mode === "tower") {
      showScreen("tower");
    }
    if (mode === "boss") {
      showScreen("boss");
    }
  });

  bossGrid.addEventListener("click", (event) => {
    const card = event.target.closest("[data-boss]");
    if (!card) {
      return;
    }
    if (!card.classList.contains("is-open")) {
      showToast("该首领尚未开放");
      return;
    }
    bossGrid.querySelectorAll("[data-boss]").forEach((item) => item.classList.toggle("is-selected", item === card));
  });

  document.querySelectorAll("[data-boss-count]").forEach((button) => {
    button.addEventListener("click", () => {
      bossState.count = Number(button.dataset.bossCount) || 1;
      document.querySelectorAll("[data-boss-count]").forEach((item) => item.classList.toggle("is-active", item === button));
      bossStartBtn.textContent = `开始挑战 · ${bossState.count} 人 · 蒋王博士`;
    });
  });

  bossStartBtn.addEventListener("click", () => {
    bossState.selectActive = false;
    renderBossSelect();
    showScreen("boss-select");
  });

  bossSelectSlots.addEventListener("click", (event) => {
    const slot = event.target.closest("[data-boss-slot]");
    if (!slot) {
      return;
    }
    bossState.activeSlot = Number(slot.dataset.bossSlot) || 0;
    renderBossSelect();
  });

  bossSelectRoster.addEventListener("click", (event) => {
    const card = event.target.closest("[data-boss-pick]");
    if (!card) {
      return;
    }
    bossState.picks[bossState.activeSlot] = card.dataset.bossPick;
    bossState.activeSlot = Math.min(bossState.activeSlot + 1, Math.max(0, Math.min(4, bossState.count) - 1));
    renderBossSelect();
  });

  bossSelectStartBtn.addEventListener("click", () => {
    const count = Math.max(1, Math.min(4, bossState.count));
    bossState.playerIds = bossState.picks.slice(0, count);
    startBossBattle();
  });

  document.querySelectorAll("[data-brawl-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.brawlMode === "single") {
        showScreen("select");
      } else {
        showScreen("multi-select");
      }
    });
  });

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-ninja-go]");
    if (target) {
      const destination = target.dataset.ninjaGo;
      if (destination === "train") {
        showScreen("ninja");
      } else if (destination === "ninja-rank" || destination === "ninja-roster" || destination === "ninja-hub") {
        showScreen(destination);
      }
      return;
    }
    const characterButton = event.target.closest("[data-ninja-character]");
    if (characterButton) {
      selectNinjaCharacter(characterButton.dataset.ninjaCharacter);
    }
  });

  ninjaRankFight.addEventListener("click", () => {
    openModeModal("敬请期待！", "决斗场段位匹配将在下一阶段开放。现在可以先进入训练场，熟悉鸡哥和丁丁的普攻、技能与替身。");
  });

  ninjaRosterStart.addEventListener("click", () => {
    showScreen("ninja");
  });

  multiSizeGroup.addEventListener("click", (event) => {
    const button = event.target.closest("[data-multi-size]");
    if (!button) {
      return;
    }
    multiState.size = Number(button.dataset.multiSize) === 3 ? 3 : Number(button.dataset.multiSize) === 4 ? 4 : 2;
    ensureMultiTeams();
    if (multiState.activeSlot >= multiState.size) {
      multiState.activeSlot = 0;
    }
    renderMultiSelect();
  });

  document.querySelector(".multi-teams").addEventListener("click", (event) => {
    const slot = event.target.closest("[data-team][data-slot]");
    if (!slot) {
      return;
    }
    multiState.activeTeam = slot.dataset.team === "blue" ? "blue" : "red";
    multiState.activeSlot = Number(slot.dataset.slot) || 0;
    renderMultiSelect();
  });

  multiRoster.addEventListener("click", (event) => {
    const button = event.target.closest("[data-multi-character]");
    if (!button) {
      return;
    }
    assignMultiCharacter(button.dataset.multiCharacter);
  });

  friendlyFireToggle.addEventListener("change", () => {
    multiState.friendlyFire = friendlyFireToggle.checked;
  });

  multiStartBtn.addEventListener("click", startMultiBattle);

  modeModalClose.addEventListener("click", closeModeModal);
  modeModal.addEventListener("click", (event) => {
    if (event.target === modeModal) {
      closeModeModal();
    }
  });

  slotTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-slot]");
    if (!button) {
      return;
    }
    selectState.activeSlot = Number(button.dataset.slot) === 2 ? 2 : 1;
    renderSelect();
  });

  selectedSlots.addEventListener("click", (event) => {
    const panel = event.target.closest(".selected-panel");
    if (!panel) {
      return;
    }
    selectState.activeSlot = Number(panel.dataset.slot) === 2 ? 2 : 1;
    renderSelect();
  });

  selectedSlots.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    const panel = event.target.closest(".selected-panel");
    if (!panel) {
      return;
    }
    event.preventDefault();
    selectState.activeSlot = Number(panel.dataset.slot) === 2 ? 2 : 1;
    renderSelect();
  });

  rosterGrid.addEventListener("click", (event) => {
    const card = event.target.closest("[data-character]");
    if (!card) {
      return;
    }
    const characterId = card.dataset.character;
    if (!CHARACTER_MAP.has(characterId)) {
      return;
    }
    selectState.picks[selectState.activeSlot] = characterId;
    saveSelection();
    renderSelect();
    const character = CHARACTER_MAP.get(characterId);
    showToast(`P${selectState.activeSlot} 已选择 ${character.name}`);
  });

  galleryFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-gallery-filter]");
    if (!button) {
      return;
    }
    setGalleryFilter(button.dataset.galleryFilter);
  });

  document.querySelectorAll("[data-gallery-demo]").forEach((button) => {
    button.addEventListener("click", () => {
      galleryState.demoKind = button.dataset.galleryDemo === "passive" ? "passive" : "active";
      renderGallery();
    });
  });

  galleryStrip.addEventListener("click", (event) => {
    if (suppressGalleryClick) {
      event.preventDefault();
      return;
    }
    const button = event.target.closest("[data-gallery-character]");
    if (!button) {
      return;
    }
    selectGalleryCharacter(button.dataset.galleryCharacter);
  });

  if (galleryPortrait) {
    galleryPortrait.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      gallerySwipe = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY
      };
      if (galleryPortrait.setPointerCapture) {
        try {
          galleryPortrait.setPointerCapture(event.pointerId);
        } catch (error) {
          // ignore pointer capture errors
        }
      }
    });

    galleryPortrait.addEventListener("pointerup", (event) => {
      if (!gallerySwipe || event.pointerId !== gallerySwipe.id) {
        return;
      }
      const swipe = gallerySwipe;
      gallerySwipe = null;
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) {
        return;
      }
      const visible = galleryVisibleCharacters();
      const current = visible.findIndex((character) => character.id === galleryState.selectedId);
      if (current < 0) {
        return;
      }
      const next = clamp(current + (dx < 0 ? 1 : -1), 0, visible.length - 1);
      if (next !== current) {
        selectGalleryCharacter(visible[next].id);
      }
    });

    galleryPortrait.addEventListener("pointercancel", () => {
      gallerySwipe = null;
    });
  }

  startBattleBtn.addEventListener("click", () => {
    if (bossState.selectActive) {
      bossState.selectActive = false;
      bossState.playerIds[0] = selectState.picks[1] || "jige";
      startBossBattle();
      return;
    }
    startBattle();
  });

  bettingOptions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-bet]");
    if (!button) {
      return;
    }
    placeBet(button.dataset.bet);
  });

  pauseBtn.addEventListener("click", () => {
    setPaused(!game.paused);
  });

  resetBtn.addEventListener("click", () => {
    restartCurrentBattle();
  });

  battleSpeedRange.addEventListener("input", () => {
    setBattleSpeed(battleSpeedRange.value);
  });

  replayBtn.addEventListener("click", () => {
    if (game.mode === "boss") {
      hideBattleResult();
      startBossBattle();
      return;
    }
    if (game.mode === "tower") {
      hideBattleResult();
      if (towerState.runActive) {
        startTowerFloor();
      } else {
        showScreen("tower");
      }
      return;
    }
    if (game.mode === "multi") {
      beginBattleSetup();
      return;
    }
    startBattle();
  });

  reselectBtn.addEventListener("click", () => {
    hideBattleResult();
    if (game.mode === "boss") {
      const count = Math.max(1, Math.min(4, bossState.count));
      for (let index = 0; index < count; index += 1) {
        bossState.picks[index] = bossState.playerIds[index] || bossState.picks[index] || "jige";
      }
      bossState.activeSlot = 0;
      showScreen("boss-select");
      return;
    }
    if (game.mode === "tower") {
      showScreen(towerState.runActive ? "tower-select" : "tower");
      return;
    }
    showScreen(game.mode === "multi" ? "multi-select" : "select");
  });

  returnMenuBtn.addEventListener("click", () => {
    hideBattleResult();
    cancelBattleTransition();
    showScreen("menu");
  });

  bgmSwitch.addEventListener("click", () => {
    startAudio();
    bgmMini.hidden = !bgmMini.hidden;
    setMusicLabel();
  });

  bgmPrevBtn.addEventListener("click", () => {
    startAudio();
    changeMenuTrack(-1);
  });

  bgmNextBtn.addEventListener("click", () => {
    startAudio();
    changeMenuTrack(1);
  });

  bgmStopBtn.addEventListener("click", () => {
    stopMenuMusic();
    showToast("主界面音乐已停止");
  });

  bgmVolume.addEventListener("click", () => {
    startAudio();
    toggleMenuVolume();
  });

  updateNoticeBtn.addEventListener("click", openUpdateNotice);
  shopButton.addEventListener("click", openShop);
  infoClose.addEventListener("click", closeInfoModal);
  infoModal.addEventListener("click", (event) => {
    const shopBuy = event.target.closest("[data-shop-buy]");
    if (shopBuy) {
      buyShopItem(shopBuy.dataset.shopBuy);
      return;
    }
    if (event.target === infoModal) {
      closeInfoModal();
    }
  });

  exitButton.addEventListener("click", openExitModal);
  cancelExitBtn.addEventListener("click", closeExitModal);
  confirmExitBtn.addEventListener("click", confirmExit);

  if (menuTitle && menuTitleTip) {
    menuTitle.addEventListener("click", () => {
      const visible = menuTitleTip.classList.toggle("is-visible");
      menuTitleTip.setAttribute("aria-hidden", String(!visible));
      unlockAchievement("title_click");
    });
    menuTitle.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        menuTitle.click();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        menuTitleTip.classList.remove("is-visible");
        menuTitleTip.setAttribute("aria-hidden", "true");
      }
    });
  }

  exitModal.addEventListener("click", (event) => {
    if (event.target === exitModal) {
      closeExitModal();
    }
  });

  effectsToggle.addEventListener("click", () => {
    const next = !settings.effects;
    setSetting("effects", next, `粒子特效：${next ? "开启" : "关闭"}`);
  });

  healthBarsToggle.addEventListener("click", () => {
    const next = !settings.healthBars;
    setSetting("healthBars", next, `头顶血条：${next ? "显示" : "隐藏"}`);
  });

  speedGroup.addEventListener("click", (event) => {
    const button = event.target.closest("[data-speed]");
    if (!button) {
      return;
    }
    const speed = Number(button.dataset.speed);
    if (SPEED_OPTIONS.includes(speed) && speed !== settings.speed) {
      setSetting("speed", speed, `对局速度：${speed.toFixed(1)}×`);
    }
  });

  musicVolumeRange.addEventListener("input", () => {
    settings.musicVolume = clamp(Number(musicVolumeRange.value) / 100, 0, 1);
    musicVolumeValue.textContent = `${Math.round(settings.musicVolume * 100)}%`;
    applyAudioVolumes();
  });
  musicVolumeRange.addEventListener("change", () => {
    saveSettings();
    showToast(`音乐音量：${Math.round(settings.musicVolume * 100)}%`);
  });

  sfxVolumeRange.addEventListener("input", () => {
    settings.sfxVolume = clamp(Number(sfxVolumeRange.value) / 100, 0, 1);
    sfxVolumeValue.textContent = `${Math.round(settings.sfxVolume * 100)}%`;
    applyAudioVolumes();
  });
  sfxVolumeRange.addEventListener("change", () => {
    saveSettings();
    showToast(`音效音量：${Math.round(settings.sfxVolume * 100)}%`);
  });

  legacyToggle.addEventListener("click", () => {
    const next = !settings.legacyProjectiles;
    setSetting("legacyProjectiles", next, `旧版逻辑：${next ? "开启" : "关闭"}`);
  });

  skipIntroToggle.addEventListener("click", () => {
    const next = !settings.skipIntro;
    setSetting("skipIntro", next, `开场动画：${next ? "关闭" : "开启"}`);
  });

  resetSettingsBtn.addEventListener("click", () => {
    Object.assign(settings, DEFAULT_SETTINGS);
    game.particles = [];
    game.shockwaves = [];
    saveSettings();
    applySettingsUI();
    showToast("设置已恢复默认");
  });

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
      const destination = button.dataset.go;
      if (destination === "battle") {
        startBattle();
      } else {
        if (bossState.selectActive && destination !== "select") {
          bossState.selectActive = false;
        }
        if (activeScreen === "battle" && game.mode === "tower" && destination === "menu") {
          openTowerExitModal();
          return;
        }
        if (destination === "select" && activeScreen === "battle-setup" && game.mode === "multi") {
          cancelBattleTransition();
          showScreen("multi-select");
          return;
        }
        if ((activeScreen === "battle" || activeScreen === "battle-setup") && destination !== "battle") {
          cancelBattleTransition();
        }
        showScreen(destination);
      }
    });
  });

  window.addEventListener("keydown", (event) => {
    if (!introComplete) {
      if (introReady && (event.key === "Enter" || event.code === "Space")) {
        event.preventDefault();
        handleIntroStart();
      }
      return;
    }

    if (infoModal.classList.contains("is-open")) {
      if (event.key === "Escape") {
        closeInfoModal();
      }
      return;
    }

    if (modeModal.classList.contains("is-open")) {
      if (event.key === "Escape") {
        closeModeModal();
      }
      return;
    }

    if (exitModal.classList.contains("is-open")) {
      if (event.key === "Escape") {
        closeExitModal();
      }
      return;
    }

    if (battleResult.classList.contains("is-open") && event.key === "Escape") {
      hideBattleResult();
      showScreen("select");
      return;
    }

    if (activeScreen === "ninja") {
      if (event.key === "Escape") {
        event.preventDefault();
        showScreen("ninja-hub");
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "w" || key === "a" || key === "s" || key === "d") {
        event.preventDefault();
        ninjaState.keys.add(key);
        return;
      }
      if (key === "j" || event.code === "Space" || event.code === "Enter") {
        event.preventDefault();
        requestNinjaAttack();
        return;
      }
      if (key === "q") {
        event.preventDefault();
        useNinjaSkill(1);
        return;
      }
      if (key === "e") {
        event.preventDefault();
        useNinjaSkill(2);
        return;
      }
      if (key === "r") {
        event.preventDefault();
        useNinjaUltimate();
        return;
      }
    }

    if (event.key === "Escape") {
      if (activeScreen === "battle") {
        cancelBattleTransition();
        showScreen("select");
      } else if (activeScreen === "battle-setup") {
        cancelBattleTransition();
        showScreen(game.mode === "multi" ? "multi-select" : "select");
      } else if (activeScreen === "select") {
        showScreen("brawl-type");
      } else if (activeScreen === "brawl-type") {
        showScreen("modes");
      } else if (activeScreen === "multi-select") {
        showScreen("brawl-type");
      } else if (activeScreen === "ninja-hub") {
        showScreen("modes");
      } else if (activeScreen === "ninja-rank" || activeScreen === "ninja-roster") {
        showScreen("ninja-hub");
      } else if (activeScreen !== "menu" && activeScreen !== "exit") {
        showScreen("menu");
      }
      return;
    }

    if (activeScreen !== "battle") {
      return;
    }

    const isInteractive = event.target instanceof Element
      && event.target.closest("button, a, input, textarea, select");

    if (event.code === "Space" && !isInteractive) {
      event.preventDefault();
      setPaused(!game.paused);
      return;
    }

    if ((event.key === "r" || event.key === "R") && !isInteractive) {
      restartCurrentBattle();
    }
  });

  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    if (key === "w" || key === "a" || key === "s" || key === "d") {
      ninjaState.keys.delete(key);
    }
  });

  let ninjaJoystickPointer = null;

  ninjaJoystick.addEventListener("pointerdown", (event) => {
    if (activeScreen !== "ninja") {
      return;
    }
    event.preventDefault();
    ninjaJoystickPointer = event.pointerId;
    if (ninjaJoystick.setPointerCapture) {
      ninjaJoystick.setPointerCapture(event.pointerId);
    }
    ninjaJoystick.classList.add("is-dragging");
    updateNinjaJoystick(event);
  });

  ninjaJoystick.addEventListener("pointermove", (event) => {
    if (event.pointerId !== ninjaJoystickPointer) {
      return;
    }
    event.preventDefault();
    updateNinjaJoystick(event);
  });

  function endNinjaJoystick(event) {
    if (event && ninjaJoystickPointer !== null && event.pointerId !== ninjaJoystickPointer) {
      return;
    }
    ninjaJoystickPointer = null;
    ninjaJoystick.classList.remove("is-dragging");
    ninjaState.joyX = 0;
    ninjaState.joyZ = 0;
    resetNinjaJoystick();
  }

  ninjaJoystick.addEventListener("pointerup", endNinjaJoystick);
  ninjaJoystick.addEventListener("pointercancel", endNinjaJoystick);
  ninjaJoystick.addEventListener("lostpointercapture", endNinjaJoystick);

  ninjaAttackBtn.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    requestNinjaAttack();
  });

  ninjaSubBtn.addEventListener("click", () => {
    requestNinjaSubstitution();
  });

  ninjaSkillOneBtn.addEventListener("click", () => {
    useNinjaSkill(1);
  });

  ninjaSkillTwoBtn.addEventListener("click", () => {
    useNinjaSkill(2);
  });

  ninjaUltBtn.addEventListener("click", () => {
    useNinjaUltimate();
  });

  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(handleViewportChange);
    resizeObserver.observe(canvas);
    resizeObserver.observe(ninjaCanvas);
  }
  window.addEventListener("resize", handleViewportChange);

  window.__game = {
    getSnapshot() {
      return {
        screen: activeScreen,
        paused: game.paused,
        over: game.over,
        timeLimitReached: game.timeLimitReached,
        map: game.map ? { id: game.map.id, name: game.map.name } : null,
        preludeActive: game.preludeActive,
        started: game.started,
        betPick: betState.pick,
        betSettled: betState.settled,
        betCoins: betState.coins,
        winnerTeam: game.winnerTeam,
        mode: game.mode,
        teamSize: game.teamSize,
        friendlyFire: game.friendlyFire,
        camera: {
          x: Number(battleCamera.x.toFixed(2)),
          y: Number(battleCamera.y.toFixed(2)),
          scale: Number(battleCamera.scale.toFixed(3))
        },
        winner: game.winner ? game.winner.char.id : null,
        elapsed: Number(game.elapsed.toFixed(3)),
        fps: Number(game.fps.toFixed(1)),
        settings: { ...settings },
        battleSpeed: Number((game.speed || 1).toFixed(1)),
        selected: { ...selectState.picks },
        world: { mode: worldMode, width: WORLD.width, height: WORLD.height, scale: worldArenaScale },
        canvas: { width: canvas.width, height: canvas.height },
        fighters: game.fighters.map((fighter) => ({
          player: fighter.player,
          character: fighter.char.id,
          name: fighter.char.name,
          x: Number(fighter.x.toFixed(2)),
          y: Number(fighter.y.toFixed(2)),
          vx: Number(fighter.vx.toFixed(2)),
          vy: Number(fighter.vy.toFixed(2)),
          hp: fighter.hp,
          maxHp: fighter.maxHp,
          skillCooldown: Number(fighter.skillCooldown.toFixed(2)),
          skillCooldownMax: fighter.skillCooldownMax,
          passiveCooldown: Number(fighter.passiveCooldown.toFixed(2)),
          jumpRope: Number(fighter.jumpRope.toFixed(2)),
          jumpRopeCooldown: Number(fighter.jumpRopeCooldown.toFixed(2)),
          shield: Boolean(fighter.shield),
          squat: fighter.squat,
          healTimer: Number(fighter.healTimer.toFixed(2)),
          urineTimer: Number(fighter.urineTimer.toFixed(2)),
          drainBuff: fighter.drainBuff,
          lowHpStacks: fighter.lowHpStacks,
          dashing: Boolean(fighter.dash),
          dashKind: fighter.dash ? fighter.dash.kind : null,
          dashPhase: fighter.dash ? fighter.dash.phase : null,
          whip: Boolean(fighter.whip),
          stunTimer: Number(fighter.stunTimer.toFixed(2)),
          freezeTimer: Number(fighter.freezeTimer.toFixed(2)),
          silenceTimer: Number(fighter.silenceTimer.toFixed(2)),
          slowTimer: Number(fighter.slowTimer.toFixed(2)),
          poison: fighter.poison ? {
            ticksLeft: fighter.poison.ticksLeft,
            tickTimer: Number(fighter.poison.tickTimer.toFixed(2))
          } : null,
          smokeTimer: Number(fighter.smokeTimer.toFixed(2)),
          manbaDefense: Number((fighter.manbaDefense || 0).toFixed(2)),
          copiedCharacterId: fighter.copiedCharacterId,
          friesCooldown: Number((fighter.friesCooldown || 0).toFixed(2)),
          entranceVisible: fighter.entranceVisible !== false,
          grandma: fighter.grandma ? { hp: fighter.grandma.hp, triggered: fighter.grandma.triggered } : null,
          rooted: fighter.stunTimer > 0,
          dingdingTriggered: fighter.dingdingTriggered
        })),
        projectiles: game.projectiles.map((projectile) => ({
          type: projectile.type,
          owner: projectile.owner.player,
          x: Number(projectile.x.toFixed(2)),
          y: Number(projectile.y.toFixed(2)),
          damage: projectile.damage,
          life: Number(projectile.life.toFixed(2)),
          speed: projectile.speed
        })),
        soldiers: game.soldiers.map((soldier) => ({
          owner: soldier.owner.player,
          x: Number(soldier.x.toFixed(2)),
          y: Number(soldier.y.toFixed(2)),
          hp: soldier.hp,
          expireTimer: Number((soldier.expireTimer || 0).toFixed(2))
        })),
        footballs: game.footballs.map((football) => ({
          owner: football.owner.player,
          x: Number(football.x.toFixed(2)),
          y: Number(football.y.toFixed(2)),
          speed: Number(football.speed.toFixed(2)),
          moveTimer: Number((football.moveTimer || 0).toFixed(2)),
          dirX: Number(football.dirX.toFixed(3)),
          dirY: Number(football.dirY.toFixed(3))
        })),
        straits: game.straits.map((strait) => ({
          owner: strait.owner.player,
          x1: strait.x1,
          x2: strait.x2,
          y: strait.y,
          height: strait.height
        })),
        banners: game.banners.map((banner) => banner.text),
        floatingTexts: game.floatingTexts.map((item) => item.text)
      };
    },
    getScreen() {
      return activeScreen;
    },
    getMusicState() {
      return {
        key: musicState.key,
        menuIndex: musicState.menuIndex,
        menuVolume: musicState.menuVolume,
        pending: musicState.pending ? { ...musicState.pending } : null,
        countdownDuration: musicState.countdownDurations,
        countdownFile: musicState.countdownFile,
        audioPaused: musicState.audio ? musicState.audio.paused : null,
        audioVolume: musicState.audio ? Number(musicState.audio.volume.toFixed(3)) : null,
        countdownPaused: musicState.countdownAudio ? musicState.countdownAudio.paused : null,
        countdownVolume: musicState.countdownAudio ? Number(musicState.countdownAudio.volume.toFixed(3)) : null
      };
    },
    getAudioCueState() {
      return { ...audioCueState };
    },
    getPreBattleAudioState() {
      return {
        file: audioCueState.prebattle,
        currentTime: prebattleAudio ? Number(prebattleAudio.currentTime.toFixed(2)) : null,
        duration: prebattleAudio && Number.isFinite(prebattleAudio.duration)
          ? Number(prebattleAudio.duration.toFixed(2))
          : null,
        paused: prebattleAudio ? prebattleAudio.paused : null,
        ended: prebattleAudio ? prebattleAudio.ended : null
      };
    },
    getIntroState() {
      return {
        complete: introComplete,
        ready: introReady,
        leaving: introLeaving,
        audio: Boolean(audioState.running)
      };
    },
    skipIntro,
    startAudio,
    showScreen,
    startBattle,
    startBattleNow,
    startMultiBattleNow,
    startBossBattle,
    startTowerRun,
    setBossCount(count) {
      bossState.count = Math.max(1, Math.min(4, Number(count) || 1));
      const button = document.querySelector(`[data-boss-count="${bossState.count}"]`);
      if (button) button.click();
    },
    getNinjaState() {
      return {
        active: ninjaState.active,
        screen: activeScreen,
        player: ninjaState.player ? {
          id: ninjaState.player.character.id,
          name: ninjaState.player.character.name,
          x: Number(ninjaState.player.x.toFixed(3)),
          y: Number(ninjaState.player.y.toFixed(3)),
          z: Number(ninjaState.player.z.toFixed(3)),
          vx: Number(ninjaState.player.vx.toFixed(3)),
          vz: Number(ninjaState.player.vz.toFixed(3)),
          hp: ninjaState.player.hp,
          maxHp: ninjaState.player.maxHp,
          ult: ninjaState.player.ult,
          invincible: Number(ninjaState.player.invincible.toFixed(2)),
          skill1Cd: Number(ninjaState.player.skill1Cd.toFixed(2)),
          skill2Cd: Number(ninjaState.player.skill2Cd.toFixed(2)),
          attackStep: ninjaState.player.attackStep,
          counter: Number(ninjaState.player.counterTimer.toFixed(2)),
          buff: Number(ninjaState.player.buffTimer.toFixed(2)),
        } : null,
        enemy: ninjaState.enemy ? {
          id: ninjaState.enemy.character.id,
          name: ninjaState.enemy.character.name,
          x: Number(ninjaState.enemy.x.toFixed(3)),
          y: Number(ninjaState.enemy.y.toFixed(3)),
          z: Number(ninjaState.enemy.z.toFixed(3)),
          vx: Number(ninjaState.enemy.vx.toFixed(3)),
          vz: Number(ninjaState.enemy.vz.toFixed(3)),
          hp: ninjaState.enemy.hp,
          maxHp: ninjaState.enemy.maxHp,
          ult: ninjaState.enemy.ult
        } : null,
        canvas: {
          width: ninjaCanvas.width,
          height: ninjaCanvas.height,
          cssWidth: Math.round(ninjaCanvas.getBoundingClientRect().width),
          cssHeight: Math.round(ninjaCanvas.getBoundingClientRect().height)
        },
        cameraX: Number(ninjaState.cameraX.toFixed(3)),
        viewUnits: NINJA_VIEW_UNITS,
        xLimit: NINJA_X_LIMIT,
        zLimit: NINJA_Z_LIMIT,
        selectedId: ninjaState.selectedId
      };
    },
    ninjaAttack: requestNinjaAttack,
    ninjaSubstitution: requestNinjaSubstitution,
    ninjaSkill: useNinjaSkill,
    ninjaUltimate: useNinjaUltimate,
    setNinjaUlt(value) {
      if (ninjaState.player) {
        ninjaState.player.ult = Math.max(0, Math.min(NINJA_MAX_ULT, Number(value) || 0));
        syncNinjaUi();
      }
    },
    setNinjaSelected(id) {
      selectNinjaCharacter(id);
    },
    startNinjaTraining,
    getTowerState() {
      return {
        best: towerState.best,
        runActive: towerState.runActive,
        floor: towerState.floor,
        playerId: towerState.playerId,
        enemies: towerState.enemies.map((enemy) => ({ ...enemy })),
        buffs: { ...towerState.buffs },
        pendingUpgrade: towerState.pendingUpgrade,
        choices: towerState.choices.slice()
      };
    },
    startTowerRun,
    startTowerFloor,
    setTowerFloor(floor) {
      const next = Math.max(1, Math.min(999, Math.floor(Number(floor) || 1)));
      towerState.floor = next;
      startTowerFloor();
    },
    applyTowerUpgrade,
    setPaused,
    reset: resetBattle,
    setAutoCast(enabled) {
      game.autoCast = Boolean(enabled);
    },
    stepSimulation(seconds) {
      const steps = Math.min(21600, Math.max(0, Math.floor(Number(seconds) / FIXED_STEP)));
      for (let index = 0; index < steps && !game.over; index += 1) {
        update(FIXED_STEP);
      }
      render();
      updateHudText();
      updateBattleHud();
      return this.getSnapshot();
    },
    forceCast(player) {
      const fighter = game.fighters.find((item) => item.player === Number(player));
      if (!fighter) {
        return false;
      }
      if (fighter.skillCooldown > 0) {
        fighter.skillCooldown = 0;
      }
      return castSkill(fighter);
    },
    setHp(player, hp) {
      const fighter = game.fighters.find((item) => item.player === Number(player));
      if (!fighter) {
        return;
      }
      fighter.hp = clamp(Number(hp) || 0, 0, fighter.maxHp);
      updateXiaotouPassive(fighter);
      if (fighter.hp <= 0) {
        checkVictory();
      }
    },
    applyHit(player, amount, kind = "projectile", fromActive = false, activeId = null) {
      const fighter = game.fighters.find((item) => item.player === Number(player));
      if (!fighter) {
        return null;
      }
      return dealSkillDamage(fighter, amount, {
        kind,
        source: enemyOf(fighter),
        skill: "debug",
        fromActive: Boolean(fromActive),
        activeId
      });
    },
    setPosition(player, x, y) {
      const fighter = game.fighters.find((item) => item.player === Number(player));
      if (!fighter) {
        return;
      }
      fighter.x = clamp(Number(x) || 0, FIELD.left + fighter.r, FIELD.right - fighter.r);
      fighter.y = clamp(Number(y) || 0, FIELD.top + fighter.r, FIELD.bottom - fighter.r);
      render();
    },
    setVelocity(player, vx, vy) {
      const fighter = game.fighters.find((item) => item.player === Number(player));
      if (!fighter) {
        return;
      }
      fighter.vx = Number(vx) || 0;
      fighter.vy = Number(vy) || 0;
      fighter.baseVx = fighter.vx;
      fighter.baseVy = fighter.vy;
    },
    setSkillCooldown(player, seconds) {
      const fighter = game.fighters.find((item) => item.player === Number(player));
      if (!fighter) {
        return;
      }
      fighter.skillCooldown = Math.max(0, Number(seconds) || 0);
    },
    setPassiveCooldown(player, seconds) {
      const fighter = game.fighters.find((item) => item.player === Number(player));
      if (!fighter) {
        return;
      }
      fighter.passiveCooldown = Math.max(0, Number(seconds) || 0);
    },
    back: handleBack
  };

  window.__g304Back = handleBack;

  loadSettings();
  unlockAchievement("first_open");
  loadSelection();
  loadBetCoins();
  loadShop();
  loadTowerBest();
  loadTowerRun();
  setMusicLabel();
  preloadCountdownDurations();
  applySettingsUI();
  randomizeMenuArt();
  ensureMultiTeams();
  renderSelect();
  renderMultiSelect();
  renderTowerHub();
  renderTowerSelect();
  renderGallery();
  loadSprites();
  applyWorldDimensions();
  fitCanvas();
  runIntro();
  requestAnimationFrame(frame);
})();
