# Collaborative Sheet

> 여러 사람이 함께 쓰고, AI에게 맡겨도 내 편집은 지켜지는 웹 스프레드시트

브라우저 탭 여러 개에서 같은 시트를 함께 편집한다. 누가 어느 칸을 보고 있는지, 누가 입력하는 중인지 바로 보인다. 범위를 골라 AI에게 편집을 맡길 수도 있다. AI가 낸 값은 곧바로 시트에 들어가지 않고, 원래 값과 나란히 비교해 본 뒤에 적용하거나 버린다.

**바로 써 보기**: https://collab-sheet-gamma.vercel.app (가입이나 로그인 없이 바로 쓸 수 있다)

## :fireworks: 화면

<p align="center"><img src="docs/images/sheet-editing.png" width="800" alt="숫자를 입력하고 머리글을 굵게 한 시트 편집 화면"></p>
<p align="center">엑셀처럼 셀을 고르고 입력하고, 단축키로 서식을 넣는다</p>

<p align="center"><img src="docs/images/collab-presence.png" width="800" alt="다른 참여자가 입력 중인 칸이 이름표와 함께 보이는 화면"></p>
<p align="center">다른 탭의 참여자가 어느 칸에 입력 중인지 이름과 색으로 보인다</p>

<p align="center"><img src="docs/images/ai-edit-preview.png" width="800" alt="AI 편집 패널과 시트 위에 원래 값과 제안 값이 함께 보이는 미리보기"></p>
<p align="center">AI 제안은 원래 값과 나란히 미리 보고 적용하거나 버린다 (가짜 응답 모드로 촬영)</p>

<p align="center"><img src="docs/images/ai-conflict-skip.png" width="800" alt="검토 중 다른 참여자가 고친 칸에 '지금 200 · 건너뜀'이 표시되고 적용 버튼이 '바뀐 1칸 빼고 적용'으로 바뀐 화면"></p>
<p align="center">검토하는 사이 다른 사람이 고친 칸은 건너뛰고 나머지만 적용한다</p>

## :point_right: 써 보기

같은 브라우저에서 이 주소를 탭 여러 개로 열면 탭마다 다른 참여자가 된다. 헤더의 [새 탭에서 함께 편집]을 눌러도 된다. 다른 브라우저나 기기와는 연결되지 않는다(과제 범위).

1. 이름을 정하고 몇 칸에 숫자를 입력한다. ⌘B(굵게)와 ⌘Z(실행 취소)도 눌러 본다.
2. 헤더의 [새 탭에서 함께 편집]으로 탭을 하나 더 열고, 두 창을 나란히 둔다. 한쪽에서 입력하거나 선택하면 다른 쪽에 바로 보인다.
3. 숫자가 든 범위를 고르고 ⌘K(Ctrl+K)를 눌러 지시를 보낸다. 우클릭해서 "AI로 편집…"을 골라도 되고, 빈 패널의 예시를 눌러도 된다. 셀이 하나씩 채워지고, 도중에 [중지]할 수 있다. 칸 위에는 원래 값과 제안 값이 같이 보인다.
4. 검토하는 동안 다른 탭에서 그 범위의 한 칸을 고쳐 본다. 그 칸에 "지금 … · 건너뜀"이 뜨고, [바뀐 1칸 빼고 적용]을 누르면 나머지 칸만 바뀐다. ⌘Z 한 번이면 AI 적용 전체가 되돌아간다.

배포본은 실제 AI에 연결되어 있다. 가짜 응답으로 바꾸는 버튼은 주소에 `?debug=1`을 붙였을 때만 보인다.

## :pushpin: 주요 기능

**엑셀처럼 편집**
- **익숙한 조작**: 셀과 범위 선택, 방향키·Enter·Tab 이동, 입력·편집 모드가 엑셀과 같다. 한글 첫 글자도 빠지지 않는다.
- **서식 단축키**: ⌘B·⌘I·⌘U로 굵게·기울임·밑줄을 바로 넣는다. "병합하고 가운데 맞춤"도 된다.
- **복사·붙여넣기**: 엑셀이나 구글 시트와 서식까지 주고받는다.
- **사라지지 않는 내용**: 새로고침하거나 모든 탭을 닫았다 열어도 내용이 남는다.
- **우클릭 메뉴**: 자주 쓰는 동작을 우클릭으로 고른다.

**함께 편집**
- **참여자 표시**: 참여자마다 이름과 색이 있고, 지금 접속한 사람 목록이 보인다.
- **실시간 반영**: 다른 사람이 고른 칸과 입력 중인 칸, 바꾼 값이 바로 보인다. 탭을 닫은 사람은 목록에서 사라진다.
- **내 변경만 실행 취소**: ⌘Z는 내가 한 변경만 되돌린다. 다른 사람의 편집은 그대로 남는다.

**AI 편집**
- **범위를 골라 지시**: 시트 내용을 참고해 고른 범위를 AI가 바꿔 준다.
- **한 칸씩 채워지는 결과**: 결과가 셀 단위로 도착하고, 도중에 멈출 수 있다.
- **비교 후 적용**: 원래 값과 제안 값을 나란히 보고 적용하거나 버린다. 적용한 결과는 실행 취소 한 번으로 모두 되돌린다.

**AI와 사람이 부딪힐 때 내 편집 보호**
- **사람의 최신 편집이 이긴다**: AI가 일하는 사이에 누군가 그 칸을 고치면, 그 칸은 건너뛰고 나머지만 적용한다.
- **검토 중인 범위만 알린다**: 다른 사람에게는 "서연 · AI 검토 중"처럼 누가 어느 범위를 검토하는지만 보이고, 확정되지 않은 제안 값은 보이지 않는다.
- **겹치면 미리 알려 준다**: 다른 사람이 AI로 작업 중인 범위와 겹치면 보내기 전에 알려 준다. 막지는 않고, 먼저 적용한 쪽이 반영된다.

## :bulb: 공동 편집과 AI가 만나는 지점

세 상황 모두 원칙 하나로 정했다. **사람에게 알리고, 사람의 최신 편집을 지킨다.** AI가 결과를 만드는 사이에 사람이 직접 바꾼 값이 더 최신의 판단이기 때문이다.

- **AI가 일하는 동안 다른 사람이 대상 셀을 고치거나 지우면**: 결과를 버리지 않고 바뀐 칸만 표시한 뒤 건너뛰고 적용한다. AI는 요청한 순간의 값으로 계산했으므로, 그 뒤에 바뀐 칸에 덮어쓰면 남의 편집을 지우거나 낡은 계산이 들어간다.
- **한 사람이 AI 결과를 검토하는 동안 다른 사람에게는**: 누가 어느 범위를 검토 중인지만 보인다. 적용할지 정해지지 않은 값이 남의 화면에 뜨면 확정된 값으로 오해할 수 있어서다.
- **두 사람이 겹치는 범위에 동시에 요청하면**: 막지 않고 알린다. 먼저 적용된 결과는 나중 사람에게 "원래 값이 바뀜"이 되어 첫 번째 규칙으로 처리된다. 탭끼리 주고받는 상태로는 동시에 보낸 두 요청을 확실히 막을 수 없어서, 불완전한 잠금 대신 경고를 골랐다.

고르지 않은 안과 자세한 이유는 [개발 문서](docs/DEVELOPMENT.md#공동-편집과-ai가-만나는-지점-결정과-이유)와 `DESIGN.md` 13·15절에 있다.

## :thinking: 주요 의사결정

- **Yjs로 동기화**: 접속 상태 공유와 "내 변경만 실행 취소"를 기본으로 준다. 전송 수단을 바꿔도 문서 모델은 그대로다.
- **탭 간 전송은 BroadcastChannel, 저장은 IndexedDB**: 전송 코드가 파일 하나라 처음부터 끝까지 읽고 설명할 수 있다.
- **상태를 세 곳으로 나눔**: 공유·저장할 것은 `Y.Doc`, 공유하되 잠깐인 것은 awareness, 탭 안에서만 쓰는 것은 Zustand. 셀 데이터의 진실 공급원이 하나라 탭 간 불일치가 생기지 않는다.
- **셀 값과 서식을 칸·필드 단위로 저장**: 두 사람이 같은 칸의 값과 굵게를 동시에 바꿔도 둘 다 남는다.
- **AI 제안은 내 탭의 초안, 적용은 한 번에**: 확정되지 않은 값이 시트나 다른 탭에 섞이지 않고, 실행 취소 한 번으로 되돌린다.
- **AI는 OpenAI 직접 연결, 허용한 모델 3개만**: 사용 한도를 한 곳에서 걸고, 공개 링크에서 비싼 모델을 부를 수 없게 했다. 반복 호출로 선불 잔액을 다 쓰지 못하게 IP별 호출 횟수(분당 10회·하루 200회)도 제한한다.
- **적은 기능을 완성도 있게**: 수식 계산, 행·열 삽입, 여러 시트는 넣지 않았다. 시트는 100행 × 26열이다.

결정별 이유와 고르지 않은 안은 [개발 문서의 의사결정 표](docs/DEVELOPMENT.md#주요-의사결정과-이유)에 있다.

## :globe_with_meridians: 네트워크 동기화로 확장한다면

문서 모델, `@sheet/core`, 실행 취소, 화면은 그대로 둔다. Yjs update와 awareness는 전송 수단과 상관없는 바이너리라서, 지금 탭끼리 주고받는 메시지를 네트워크로 보내면 된다. 바뀌는 것은 여섯 가지다.

1. **전송 계층**: `apps/web/src/collab/broadcastProvider.ts`를 WebSocket(y-websocket이나 Hocuspocus)으로 바꾼다.
2. **진실 공급원**: 서버가 문서를 DB에 저장하고, IndexedDB는 오프라인 편집과 빠른 첫 화면을 위한 캐시로 남는다.
3. **문서 식별과 권한**: URL에 문서 ID를 넣고, 서버가 연결마다 인증과 권한을 확인한다.
4. **참여자 정체성**: 이름과 색을 계정에서 가져오고, 한 사람의 여러 탭을 묶어 보여 준다.
5. **지연을 전제로 한 표시**: AI 적용 직전에 서버 기준 값으로 한 번 더 확인한다.
6. **AI 호출 제한**: 지금은 서버 메모리에 IP별 횟수 제한(분당 10회·하루 200회)을 두고 Vercel에서만 센다(`vercel dev`도 Vercel로 보고 센다). 인스턴스가 다시 뜨면 하루 횟수가 처음부터 다시 세어지는 최선 노력이고, 같은 공인 IP(NAT) 뒤 사용자들은 한도를 나눠 쓴다. 계정이 생기면 사용자와 문서 단위의 호출 제한을 공유 저장소에 둔다.

항목별 자세한 설계는 [개발 문서](docs/DEVELOPMENT.md#네트워크-기반-동기화로-확장한다면)에 있다.

## :computer: 로컬 실행

필요한 도구는 [mise](https://mise.jdx.dev)(Node와 pnpm 버전 관리)다.

```bash
mise install            # mise.toml의 node 24.22.1, pnpm 10.34.6 설치
node -v                 # v24.22.1 확인 — 다른 Node가 PATH 앞에 있으면 mise 버전이 가려진다
pnpm install            # 의존성 설치, Git hooks(.githooks/) 연결
cp apps/web/.env.example apps/web/.env.local   # OPENAI_API_KEY 채우기 (AI 편집용)
pnpm dev                # http://localhost:3000
```

API 키는 서버에서만 읽는다(`apps/web/src/app/api/ai/route.ts`). 개발 서버는 **가짜 응답 모드**로 시작하고, 왼쪽 위 버튼으로 실제 AI와 바꿀 수 있다. 키가 없어도 가짜 응답으로 전체 흐름을 볼 수 있다. 배포본에서는 주소에 `?debug=1`을 붙였을 때만 이 버튼이 보인다.

배포본과 똑같이 보려면(실제 AI가 기본, 디버깅 버튼 숨김) 프로덕션 빌드로 실행한다. 이때는 `OPENAI_API_KEY`가 필요하다. 키가 없으면 주소에 `?debug=1`을 붙여 가짜 응답으로 바꾸면 된다.

```bash
pnpm build
pnpm start              # http://localhost:3000
```

공동 편집은 같은 브라우저에서 같은 주소를 탭 여러 개로 열어 확인한다. `localhost`와 `127.0.0.1`은 서로 다른 origin이라 둘 사이는 동기화되지 않는다.

테스트와 검증 명령은 [개발 문서의 검증](docs/DEVELOPMENT.md#검증) 절에 있다.

## :sparkles: 기술 스택

<p>
<img src="https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white">
<img src="https://img.shields.io/badge/react-61DAFB?style=for-the-badge&logo=react&logoColor=black">
<img src="https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
<img src="https://img.shields.io/badge/yjs-30BCED?style=for-the-badge&logoColor=white">
<img src="https://img.shields.io/badge/zustand-443E38?style=for-the-badge&logoColor=white">
<img src="https://img.shields.io/badge/styled--components-DB7093?style=for-the-badge&logo=styledcomponents&logoColor=white">
</p>
<p>
<img src="https://img.shields.io/badge/openai-412991?style=for-the-badge&logo=openai&logoColor=white">
<img src="https://img.shields.io/badge/ai%20sdk-000000?style=for-the-badge&logo=vercel&logoColor=white">
<img src="https://img.shields.io/badge/vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white">
<img src="https://img.shields.io/badge/playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white">
<img src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white">
<img src="https://img.shields.io/badge/vercel-000000?style=for-the-badge&logo=vercel&logoColor=white">
</p>

## :books: 더 읽기

- [개발 문서](docs/DEVELOPMENT.md): 코드 읽는 순서, 폴더 구조, 의사결정 표, 네트워크 확장 설계, 검증
- [설계 판단 근거](DESIGN.md): 결정마다 검토한 대안과 자세한 이유
- [LLM 활용 리포트](LLM_REPORT.md): AI를 어떻게 썼고, 어떤 제안을 기각하거나 고쳤는지
