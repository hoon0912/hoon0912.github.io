# hoon0912.github.io

GitHub Pages가 자동으로 빌드하는 Jekyll 사이트입니다.

## 글 쓰기

`_posts/2027-01-05-my-first-post.md`처럼 `날짜-영문제목.md` 이름으로 파일을 만들고 push하면 공개됩니다.

```markdown
---
title: 글 제목
description: 목록에 보일 한 줄 요약
tags: [vector-search]
---
본문
```

- 공개하지 않을 글은 `_drafts/`에 둡니다. 저장소가 공개라면 파일 자체는 GitHub에서 보입니다.
- 날짜가 미래인 글은 그 날짜 이후에 다시 빌드해야 나타납니다.

## 고칠 곳

- 사이트 이름과 소개: `_config.yml`
- 프로젝트 목록: `_data/projects.yml`
- 첫 화면 문구: `index.html`
- 색과 글꼴: `assets/style.css`

## 로컬에서 보기

최신 Ruby가 필요합니다(macOS 기본 Ruby 2.6으로는 설치되지 않음).

```bash
bundle install
bundle exec jekyll serve --drafts
```
