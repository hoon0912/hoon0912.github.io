# 오픈소스 내부 동작 노트

## 노트 쓰고 발행하기

1. 처음 한 번 `npm install`을 실행합니다. Node 24를 권합니다.
2. `npm run new -- Kafka linger-ms-default`로 템플릿을 만듭니다. 이전 노트에서 이어지면 `--from kafka/이전-노트#2`를 붙입니다(2는 "아직 모르는 것"의 번호).
3. `src/content/notes/kafka/linger-ms-default.md`에 메타데이터와 답, 근거, 아직 모르는 것을 채웁니다.
4. 코드는 GitHub에서 줄을 고르고 `y` 키를 누른 뒤 주소를 `src="..."`에 넣습니다.
5. `npm run dev`로 확인합니다. 빠진 항목이 있으면 화면과 터미널에 나옵니다.
6. `npm run build`가 성공하면 커밋하고 `main`에 push합니다. GitHub Actions가 검사한 뒤 배포합니다.

주소는 폴더와 파일 이름으로 정해지므로, 발행한 뒤에는 이름을 바꾸지 않습니다.

## 주간 글

`src/content/posts/영문-주소.md`에 `title`, `description`, `date`, `lang`, `notes`(노트 주소 3~5개)와 본문을 씁니다. 형식은 [예시 글](src/content/posts/when-kafka-producer-sends.md)을 참고하세요.

## 그 밖에

- `example: true`인 노트와 글은 `npm run dev`에서만 보이고 배포에서는 빠집니다.
- 색, 글자, 간격은 `src/styles/tokens.css`, 사이트 이름과 소개는 `src/site.ts`에서 바꿉니다.
- 저장소의 Settings → Pages → Source는 **GitHub Actions**여야 합니다.
