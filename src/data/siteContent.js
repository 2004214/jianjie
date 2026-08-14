// =============================================================================
// 个人简介站 - 站点内容数据层
// 默认占位内容 + localStorage 读写。所有内容可在网页"编辑模式"中修改。
// =============================================================================

export const SITE_CONTENT_STORAGE_KEY = 'personal-site-content-v1';

export const SECTION_ORDER = ['profile', 'competition', 'skills', 'leadership', 'about'];

export const DEFAULT_SITE_CONTENT = {
    meta: {
        name: '左志豪',
        subtitle: '欢迎来到左志豪的个人空间',
        avatar: '',
    },
    sections: [
        {
            id: 'profile',
            title: '个人简介',
            icon: '👤',
            items: [
                {
                    id: 'profile-1',
                    title: '关于我',
                    image: '',
                    description:
                        '在这里介绍你自己：专业、兴趣、座右铭……点击右下角“编辑”按钮，即可上传照片并修改这段介绍。',
                },
                {
                    id: 'profile-2',
                    title: '教育背景',
                    image: '',
                    description: '填写你的学校、专业、学习经历与收获。',
                },
                {
                    id: 'profile-3',
                    title: '个人经历',
                    image: '',
                    description: '可以继续补充你的成长经历或重要节点。',
                },
            ],
        },
        {
            id: 'competition',
            title: '竞赛',
            icon: '🏆',
            items: [
                {
                    id: 'competition-1',
                    title: '竞赛名称',
                    image: '',
                    description: '填写比赛名称、获奖情况、你的角色与成果。',
                },
                {
                    id: 'competition-2',
                    title: '竞赛名称二',
                    image: '',
                    description: '可以继续添加更多竞赛经历。',
                },
                {
                    id: 'competition-3',
                    title: '竞赛名称三',
                    image: '',
                    description: '可以继续添加更多竞赛经历。',
                },
            ],
        },
        {
            id: 'skills',
            title: '技能',
            icon: '🛠️',
            items: [
                {
                    id: 'skills-1',
                    title: '技能名称',
                    image: '',
                    description: '描述一项技能：熟练程度、相关项目或作品。',
                },
                {
                    id: 'skills-2',
                    title: '技能名称二',
                    image: '',
                    description: '可以继续添加更多技能。',
                },
                {
                    id: 'skills-3',
                    title: '技能名称三',
                    image: '',
                    description: '可以继续添加更多技能。',
                },
            ],
        },
        {
            id: 'leadership',
            title: '学生干部经历',
            icon: '🎓',
            items: [
                {
                    id: 'leadership-1',
                    title: '职务名称',
                    image: '',
                    description: '描述你的学生干部经历：组织、职责与成绩。',
                },
                {
                    id: 'leadership-2',
                    title: '职务名称二',
                    image: '',
                    description: '可以继续添加更多学生干部经历。',
                },
                {
                    id: 'leadership-3',
                    title: '职务名称三',
                    image: '',
                    description: '可以继续添加更多学生干部经历。',
                },
            ],
        },
        {
            id: 'about',
            title: '关于',
            icon: '✨',
            items: [
                {
                    id: 'about-1',
                    title: '联系方式',
                    image: '',
                    description: '填写邮箱、微信、社交账号等联系方式。',
                },
                {
                    id: 'about-2',
                    title: '兴趣爱好',
                    image: '',
                    description: '写写你的爱好、生活和想说的话。',
                },
                {
                    id: 'about-3',
                    title: '更多关于我',
                    image: '',
                    description: '任何想补充的内容都可以写在这里。',
                },
            ],
        },
    ],
};

function createId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 生成一个新条目对象（编辑面板"添加条目"用）。
 */
export function createEmptyItem(sectionId) {
    return {
        id: createId(sectionId),
        title: '新条目',
        image: '',
        description: '',
    };
}

/**
 * 从 localStorage 读取内容；不存在或损坏时返回默认内容。
 */
export function loadSiteContent() {
    try {
        const raw = localStorage.getItem(SITE_CONTENT_STORAGE_KEY);
        if (!raw) return cloneDefault();
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.sections) || !parsed.meta) return cloneDefault();
        return parsed;
    } catch (e) {
        return cloneDefault();
    }
}

export function saveSiteContent(data) {
    try {
        localStorage.setItem(SITE_CONTENT_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.warn('[siteContent] 保存失败（可能超出 localStorage 容量）：', e);
    }
}

export function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_SITE_CONTENT));
}

/**
 * 校验导入的 JSON 是否符合站点内容结构，合法则返回，不合法抛错。
 */
export function validateImportedContent(rawText) {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') throw new Error('数据格式不正确');
    if (!parsed.meta || typeof parsed.meta !== 'object') throw new Error('缺少 meta 字段');
    if (!Array.isArray(parsed.sections) || parsed.sections.length === 0) {
        throw new Error('缺少 sections 字段');
    }
    parsed.sections.forEach((section) => {
        if (!section || typeof section.id !== 'string') throw new Error('板块缺少 id');
        if (!Array.isArray(section.items)) section.items = [];
        section.items.forEach((item) => {
            if (!item || typeof item.id !== 'string') throw new Error('条目缺少 id');
            if (typeof item.title !== 'string') item.title = '';
            if (typeof item.image !== 'string') item.image = '';
            if (typeof item.description !== 'string') item.description = '';
        });
    });
    return parsed;
}
