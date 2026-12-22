// 신세대 지붕공사 — 운영 설정
window.SINSEDAE_CONFIG = {
  // 블로그 스냅샷 사용 시 비워 둠
  ENDPOINT: '',
  // 상담 접수 웹 앱 주소
  DB_ENDPOINT: 'https://script.google.com/macros/s/AKfycbyp11lGHvdFYPila-piZMYTY8ly_v2NNq6on4qS08IUVUVRioO9oz9cPG1hITpOtEM_mw/exec',
  // 전용 상담 시트 식별 이름
  DB_CLIENT: '신세대 지붕공사',
  // 온라인 접수 활성 잠금 (확정 안내 및 시행 시점 설정 전까지 비활성 유지)
  DB_LIVE_ENABLED: false,
  DB_EFFECTIVE_AT: null,
  DB_DISCLOSURES: {
    retentionPeriod: '',
    consentVersion: '',
    noticeDate: '',
    effectiveDate: '',
    overseasRecipient: '',
    overseasContact: '',
    overseasCountry: '',
    inquiryContact: '주식회사 신세대 010-4864-8504',
  },
  SHOW_DRAFT_SLOTS: false,
};
