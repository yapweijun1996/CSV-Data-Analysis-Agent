/** Internal card ids never belong in user-facing text; show the chart's title instead. */
const CARD_ID_PATTERN = /\bcard-\d+(?:-\d+(?:\.\d+)?)?/g;
const DANGLING_LABEL_PATTERN = /(?:^|[\s,;，；、(（])(?:支持卡片|证据卡片|相关卡片|Supporting cards?|Evidence cards?|Supported by cards?|Cards?)\s*[:：]\s*[.。,，;；)）]*\s*$/gim;

export const humanizeCardIds = (text: string, titleById: ReadonlyMap<string, string>): string => {
    if (!text || !text.includes('card-')) return text;
    const replaced = text.replace(CARD_ID_PATTERN, id => {
        const title = titleById.get(id);
        return title ? `「${title}」` : '';
    });
    return replaced
        .replace(DANGLING_LABEL_PATTERN, '')
        .replace(/[ \t]+([.。,，;；])/g, '$1')
        .replace(/[ \t]{2,}/g, ' ')
        .trimEnd();
};
