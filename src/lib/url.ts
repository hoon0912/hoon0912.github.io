const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** 사이트 안의 절대 경로에 배포 하위 경로를 붙인다. */
export const url = (path: string) => base + path;
