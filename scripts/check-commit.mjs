import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
// 커밋 규칙 본문: .codex/skills/sheet-commit/SKILL.md. 제목 형식·작성 주체 태그·본문·AI 트레일러 금지만 기계로 본다.
// git과 같은 주석 문자를 쓰고, commit -v의 scissors 아래 diff는 본문에서 제외한다.
const configured = spawnSync('git', ['config', 'core.commentChar'], { encoding: 'utf8' }).stdout?.trim();
const comment = configured?.length === 1 ? configured : '#';
const escaped = comment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const message = readFileSync(process.argv[2], 'utf8')
  .split(new RegExp(`^${escaped} -+ >8 -+$`, 'm'))[0]
  .replace(new RegExp(`^${escaped}.*$`, 'gm'), '').trim();
const errors = [];
if (!/^(Merge|Revert|fixup!|squash!)/.test(message)) {
  const subject = message.split('\n')[0];
  if (!/^(feat|fix|refactor|docs|chore|test): \S.* \[(llm|human|llm\+human)\]$/.test(subject))
    errors.push('제목은 `<type>: <요약> [llm|human|llm+human]` 형식이어야 합니다 (type: feat·fix·refactor·docs·chore·test).');
  if (!/^[^\n]+\n\s*\n\S/.test(message)) errors.push('커밋 본문에 변경 이유와 검증 결과를 작성하세요.');
}
if (/^(Co-Authored-By|Claude-Session):/im.test(message))
  errors.push('AI 트레일러(Co-Authored-By, Claude-Session)를 넣지 마세요. 작성 주체는 제목 태그로만 표기합니다.');
for (const e of errors) console.error(e);
if (errors.length) process.exitCode = 1;
