// 출력 준비 화면: STL → 3DWOX 슬라이싱 → 프린터 준비 → 출력 · 후처리 → 제출 점검 (모든 도면 공통)

export function printPageHtml({ wave, leaves }) {
  return `
  <section class="hx basic">
    <div class="hx-in">
      <div class="hx-txt">
        <a class="hx-back" href="#/">← 첫 화면</a>
        <span class="rule"></span>
        <h1>출력 준비와<br>제출 점검</h1>
        <p class="hx-lead">모델링을 마친 뒤 <b>STL 내보내기 → 3DWOX 슬라이싱 → 프린터 준비 → 출력 · 후처리 → 정리</b>까지 순서대로 점검합니다. 값은 연습용 예이고, 시험장에서는 <b>감독관 지시</b>가 우선입니다.</p>
      </div>
      <ol class="hx-how">
        <li><b>STL</b><span>조립품을 하나의 파일로, 단위 밀리미터.</span></li>
        <li><b>슬라이싱</b><span>출력 방향 · 서포트 · 바닥 보조 · 출력 시간.</span></li>
        <li><b>출력</b><span>베드 · 필라멘트 확인, 첫 층 지켜보기.</span></li>
        <li><b>후처리 · 정리</b><span>서포트 제거, 움직임 확인, 장비 정리.</span></li>
      </ol>
    </div>
    ${leaves}
  </section>
  ${wave}
  <div class="wrap">
    <section class="sec">
      <div class="sec-h"><span class="rule"></span><h2>1. 인벤터에서 STL 내보내기</h2></div>
      <div class="two">
        <div class="card"><ol class="isteps">
          <li>조립품(<b>.iam</b>)을 연 채로 <b>파일</b> › <b>내보내기</b> › <b>CAD 형식</b>.</li>
          <li>파일 형식 <b>STL 파일 (*.stl)</b> → <b>옵션</b>.</li>
          <li>옵션을 오른쪽 표처럼 맞추고 <b>확인</b> → 이름을 넣고 <b>저장</b>.</li>
          <li>3DWOX 에 불러와 크기가 도면과 같은지 봅니다 (도면마다 '출력 정보' 탭에 크기가 있어요).</li></ol></div>
        <div class="card"><table class="kv">
          <tr><th>단위</th><td><b>밀리미터</b> — cm · 인치면 크기가 10 배 · 25.4 배로 달라짐</td></tr>
          <tr><th>해상도</th><td><b>높음</b> (둥근 면이 매끈하게)</td></tr>
          <tr><th>구조</th><td><b>하나의 파일</b> — 두 부품이 조립 위치 그대로</td></tr>
          <tr><th>형식</th><td>이진</td></tr></table></div>
      </div>
    </section>
    <section class="sec">
      <div class="sec-h"><span class="rule"></span><h2>2. 3DWOX Desktop 슬라이싱</h2><p class="muted">3DWOX Desktop (x64 build) · 프로파일 Sindoh PLA 화면 기준. 시험장 PC 의 버전 · 감독관 지시가 다르면 그것을 따르세요.</p></div>
      <div class="two">
        <div class="card"><ol class="isteps">
          <li>메뉴 <b>설정 › 프린터 설정</b>에서 시험장 프린터 기종인지 확인합니다.</li>
          <li>왼쪽 <b>LOAD</b> (또는 <b>파일 › 모델 불러오기</b>, Ctrl+O)로 STL 을 엽니다. 왼쪽 아래 축 표시처럼 <b>Z 가 위</b>라서 인벤터 STL 은 <b>뒷면이 바닥</b>인 채로 놓입니다.</li>
          <li><b>출력 방향</b>: 오른쪽 도구 막대 <b>회전</b>(둥근 화살표) 아이콘으로 돌리고, <b>이동</b>(십자 화살표)으로 베드 가운데에 둡니다. 조립된 채로 출력하므로 <b>끼워맞춤 틈(0.5)이 세로 벽</b>이 되게 놓는 것이 먼저입니다(틈이 가로면 위 면이 처지거나 틈 속 서포트 때문에 붙음). 도면마다 '출력 정보' 탭에 6방향을 계산한 추천 방향과 그림이 있어요.</li>
          <li>메뉴 <b>모드 › 고급 모드</b> → 왼쪽 <b>SETTINGS</b>. 프로파일 <b>Sindoh PLA</b>, 카트리지(1) 에서 오른쪽 표처럼 맞추고 <b>확인</b>.</li>
          <li>오른쪽 아래 <b>PRINT</b> 로 슬라이싱 → <b>예상 출력 시간</b>이 시험 시간 안인지, 층 미리보기에서 <b>틈이 막히지 않았는지</b> 확인 → <b>파일 › 출력</b>(Ctrl+P) 또는 <b>파일 › G-code 저장하기</b>.</li></ol></div>
        <div class="card"><h3>고급 모드 값 (Sindoh PLA)</h3><table class="kv">
          <tr><th>품질 / 외곽</th><td>레이어 높이 · 바닥 레이어 높이 <b>0.20</b> · 외벽 두께 · 윗면/아랫면 두께 <b>0.80</b></td></tr>
          <tr><th>재질</th><td>노즐 온도 <b>200 °C</b> · 베드 온도 <b>60 °C</b></td></tr>
          <tr><th>서포트</th><td>생성 위치: 기본 '사용 안 함' → <b>서포트 만들기</b>로 바꿈</td></tr>
          <tr><th>베드 고정</th><td>베드 고정 타입 <b>래프트 (Raft)</b> (기본)</td></tr>
          <tr><th>내부 채움 / 속도</th><td>채우기 밀도 <b>15 %</b> · 프린트 속도 <b>40 mm/s</b> (첫 레이어 10)</td></tr>
          <tr><th>리트랙션 / 냉각</th><td>켬 (기본값 그대로)</td></tr>
          <tr><th>기타</th><td>형상 오류 보정: 형상 통합 옵션 A 만 체크 (기본)</td></tr></table>
          <p class="small muted">서포트 생성 위치 목록에 바닥(베드)에서만 올라오는 항목이 있으면 그쪽이 부품 사이 0.5 틈에 서포트가 끼지 않아 좋습니다. Z 오프셋 등 나머지는 기본값 그대로 둡니다.</p></div>
      </div>
    </section>
    <section class="sec">
      <div class="sec-h"><span class="rule"></span><h2>3. 프린터 준비 → 출력 → 마무리</h2></div>
      <div class="card"><ol class="isteps">
        <li><b>출력 전</b>: 베드 위 이물질을 치우고 수평(레벨링) 상태를 확인합니다. 필라멘트 종류를 확인하고 노즐을 예열해 필라멘트가 잘 나오는지 봅니다.</li>
        <li><b>첫 층</b>을 지켜봅니다. 베드에 고르게 붙지 않으면 바로 멈추고 베드를 정리한 뒤 다시 시작합니다.</li>
        <li><b>출력 후</b>: 베드가 식은 뒤 스크레이퍼로 떼어 냅니다(손 쪽으로 밀지 않기). 니퍼 · 롱노즈로 <b>서포트와 래프트</b>을 깨끗이 제거합니다.</li>
        <li>틈 사이 찌꺼기를 빼고 부품② 를 <b>살살</b> 움직여 봅니다. 처음에 뻑뻑하면 조금씩 돌려 풀고, 힘으로 꺾지 않습니다.</li>
        <li><b>정리</b>: 베드 · 노즐 주변 찌꺼기, 공구를 정리하고 장비를 시험 전 상태로 둡니다.</li></ol></div>
    </section>
    <section class="sec">
      <div class="sec-h"><span class="rule"></span><h2>4. 제출 전 점검표</h2></div>
      <div class="two">
        <div class="card"><h3>모델링</h3><ul class="p3-check">
          <li>부품마다 전체 크기가 도면과 같다 (iProperties › 물리적, 또는 검사 › 측정)</li>
          <li>A · B 를 틈 0.5 로 정했고 스케치에 그 숫자를 넣었다</li>
          <li>주서의 모따기 · 라운드를 빠뜨리지 않았다</li>
          <li>비번호를 <b>도면에 표시된 면</b>에 새겼다 (깊이 1)</li>
          <li>조립품 간섭 검사 → 간섭 없음, 끌어 보면 움직인다</li></ul></div>
        <div class="card p3-warn"><h3>감점 · 실격이 되기 쉬운 것</h3><ul class="p3-check bad">
          <li>비번호가 없거나 도면과 다른 곳에 있음</li>
          <li>두 부품이 붙어 <b>움직이지 않음</b></li>
          <li>서포트 · 래프트가 남아 있음</li>
          <li>STL 단위 실수로 크기가 다름</li>
          <li>저장 위치 · 파일 이름이 지시와 다름</li>
          <li>시간 안에 출력이 끝나지 않음</li></ul></div>
      </div>
      <p class="small muted">시험 시간, 제출물(모델링 원본 · STL · 슬라이서 출력 파일), 파일 이름 규칙은 회차마다 바뀔 수 있습니다. Q-Net 공개문제의 <b>수험자 유의사항</b>과 감독관 안내를 먼저 따르세요.</p>
    </section>
    <section class="sec">
      <div class="card basic-end"><b>도면별 출력 정보</b>(크기 · 출력 방향 · 비번호 위치)는 도면 페이지의 '출력 정보' 탭에 있습니다.
        <a class="btn primary" href="#/list">도면 고르기 →</a></div>
    </section>
  </div>`;
}
