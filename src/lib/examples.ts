/** 예시(example: true)는 개발 서버와 build:examples에서만 보인다. */
export const showExamples = import.meta.env.DEV || process.env.SHOW_EXAMPLES === '1';
