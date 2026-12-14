import { Link } from 'react-router-dom'
import { Masthead } from '../components/ui.tsx'

const rows: [string, string][] = [
  ['안전하게 보관돼요', '답변은 공개되지 않는 곳에 저장되고, 회원가입 없이도 내 답변은 나만 고칠 수 있어요. 이메일·전화번호·실명은 받지 않아요.'],
  ['방 사람들끼리만 봐요', '결과는 같은 방 참가자에게만 보여요. 이름 공개를 끄면 익명으로만 들어가요.'],
  ['때가 되면 지워져요', '보관 기간(7·30·90일)이 지나면 방과 답변이 자동으로 지워져요. 결과 화면에서 내 데이터를 언제든 바로 지울 수도 있어요.'],
  ['민감한 건 묻지 않아요', '정치·종교·건강·소득 같은 건 묻지도, 추측하지도 않아요. 답변을 외부 AI에 보내지도 않아요.'],
  ['재미로 봐 주세요', '심리 검사나 성격 진단이 아니라, 올해 겪은 문화로 보는 재미용 캐릭터예요.'],
]

export default function Privacy() {
  return (
    <main className="page" style={{ maxWidth: 760 }}>
      <Masthead />
      <div className="micro" style={{ marginTop: 24 }}>PRIVACY · 개인정보 안내</div>
      <h1 className="disp" style={{ fontSize: 'clamp(40px,8vw,72px)', marginTop: 8 }}>내 답변은 안전해요</h1>
      <div style={{ marginTop: 24, display: 'grid', gap: 12 }}>
        {rows.map(([k, v]) => (
          <div key={k} className="card"><div className="head" style={{ fontSize: 18 }}>{k}</div><p style={{ marginTop: 6, lineHeight: 1.6 }}>{v}</p></div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 20, fontSize: 13 }}>설문 사진은 각 카드에 출처와 라이선스를 표시했고, 상업적으로 쓰지 않아요.</p>
      <Link className="btn" to="/" style={{ marginTop: 20 }}>처음으로</Link>
    </main>
  )
}
