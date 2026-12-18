import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './App.css'

type TransactionType = 'income' | 'expense'
type Transaction = {
  id: string
  title: string
  category: string
  amount: number
  date: string
  type: TransactionType
}
type TransactionRow = Omit<Transaction, 'amount' | 'type'> & { amount: number | string; type: string }

function toTransaction(row: TransactionRow): Transaction {
  return {
    ...row,
    amount: Number(row.amount),
    type: row.type === 'income' ? 'income' : 'expense',
  }
}

type IconName =
  | 'grid'
  | 'receipt'
  | 'chart'
  | 'settings'
  | 'plus'
  | 'chevron-left'
  | 'chevron-right'
  | 'search'
  | 'wallet'
  | 'arrow-up'
  | 'arrow-down'
  | 'dots'
  | 'close'
  | 'coffee'
  | 'home'
  | 'car'
  | 'heart'
  | 'shopping'
  | 'briefcase'
  | 'gift'

const LEGACY_STORAGE_KEY = 'haru-ledger-transactions'
const expenseCategories = ['식비', '생활', '교통', '건강', '쇼핑', '문화', '기타']
const incomeCategories = ['급여', '용돈', '부수입', '기타']

function isStoredTransaction(value: unknown): value is Transaction {
  if (typeof value !== 'object' || value === null) return false
  const transaction = value as Record<string, unknown>
  return (
    typeof transaction.id === 'string' &&
    typeof transaction.title === 'string' &&
    typeof transaction.category === 'string' &&
    typeof transaction.amount === 'number' &&
    typeof transaction.date === 'string' &&
    (transaction.type === 'income' || transaction.type === 'expense')
  )
}

function loadLegacyTransactions(): { transactions: Transaction[]; error: string } {
  try {
    const saved = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!saved) return { transactions: [], error: '' }
    const parsed: unknown = JSON.parse(saved)
    if (Array.isArray(parsed) && parsed.every(isStoredTransaction)) {
      return { transactions: parsed, error: '' }
    }
    return { transactions: [], error: '기존 브라우저 내역 형식을 확인할 수 없어 자동 가져오기를 할 수 없어요.' }
  } catch {
    return { transactions: [], error: '기존 브라우저 내역을 읽을 수 없어 자동 가져오기를 할 수 없어요.' }
  }
}

function localDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    receipt: <><path d="M5 3.5h14v17l-3.5-2-3.5 2-3.5-2L5 20.5z" /><path d="M8.5 8h7M8.5 12h7" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.8Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    'chevron-left': <path d="m15 18-6-6 6-6" />,
    'chevron-right': <path d="m9 18 6-6-6-6" />,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    wallet: <><path d="M4 6.5h15a2 2 0 0 1 2 2v10H5a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2h13" /><path d="M21 12h-5a2 2 0 0 0 0 4h5" /><path d="M16 14h.01" /></>,
    'arrow-up': <><path d="M12 19V5M6 11l6-6 6 6" /></>,
    'arrow-down': <><path d="M12 5v14m6-6-6 6-6-6" /></>,
    dots: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    coffee: <><path d="M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" /><path d="M17 10h1a3 3 0 1 1 0 6h-1M8 3v2M13 3v2" /></>,
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    car: <><path d="m5 11 1.5-5h11l1.5 5M3 11h18v7H3z" /><path d="M6 18v2m12-2v2M6 14h.01M18 14h.01" /></>,
    heart: <path d="M20.8 8.8c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z" />,
    shopping: <><path d="M4 8h16l-1 13H5L4 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V4h8v3M3 12h18m-11 0v2h4v-2" /></>,
    gift: <><rect x="3" y="9" width="18" height="12" rx="1" /><path d="M2 6h20v3H2zM12 6v15m0-15H8.5a2.5 2.5 0 1 1 2.5-2.5V6Zm0 0h3.5a2.5 2.5 0 1 0-2.5-2.5" /></>,
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('ko-KR').format(amount)
}

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day)
  return `${month}월 ${day}일 ${new Intl.DateTimeFormat('ko-KR', { weekday: 'short' }).format(value)}`
}

function categoryIcon(category: string): IconName {
  if (category === '식비') return 'coffee'
  if (category === '생활') return 'home'
  if (category === '교통') return 'car'
  if (category === '건강') return 'heart'
  if (category === '쇼핑') return 'shopping'
  if (category === '급여' || category === '부수입') return 'briefcase'
  if (category === '용돈') return 'gift'
  return 'receipt'
}

function AuthPage({ initialError }: { initialError: string }) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) {
      setError('Supabase 설정을 먼저 완료해 주세요.')
      return
    }

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email')).trim()
    const password = String(formData.get('password'))
    const displayName = String(formData.get('name') ?? '').trim()
    setError('')
    setNotice('')
    setIsSubmitting(true)

    try {
      const { data, error: authError } = isSignUp
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName } },
          })
        : await supabase.auth.signInWithPassword({ email, password })

      if (authError) {
        setError(authError.message)
      } else if (isSignUp && !data.session) {
        setNotice('가입 확인 메일을 보냈어요. 메일의 링크를 눌러 인증을 완료해 주세요.')
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : '인증 요청에 실패했어요.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function changeMode() {
    setIsSignUp((current) => !current)
    setError('')
    setNotice('')
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/" aria-label="하루 가계부">
          <span className="brand-mark"><Icon name="wallet" size={21} /></span>
          <span>하루<span className="brand-light">가계부</span></span>
        </Link>
        <p className="eyebrow">YOUR PERSONAL LEDGER</p>
        <h1>{isSignUp ? '나만의 가계부를 시작해요' : '다시 오셨네요'}</h1>
        <p className="auth-description">로그인하면 내 수입과 지출을 안전하게 관리할 수 있어요.</p>

        {!isSupabaseConfigured && (
          <p className="auth-alert" role="alert">
            Supabase 설정이 필요해요. 프로젝트 루트에 <code>.env.local</code>을 만들고 안내된 환경 변수를 입력해 주세요.
          </p>
        )}
        {(error || initialError) && <p className="auth-alert" role="alert">{error || initialError}</p>}
        {notice && <p className="auth-notice" role="status">{notice}</p>}

        <form className="auth-form" onSubmit={submitAuth}>
          {isSignUp && (
            <label className="form-label">
              이름
              <input name="name" type="text" autoComplete="name" placeholder="이름을 입력해 주세요" required maxLength={40} />
            </label>
          )}
          <label className="form-label">
            이메일
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </label>
          <label className="form-label">
            비밀번호
            <input name="password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} placeholder={isSignUp ? '8자 이상 입력해 주세요' : '비밀번호를 입력해 주세요'} required minLength={isSignUp ? 8 : undefined} />
          </label>
          <button className="primary-button auth-submit" type="submit" disabled={!isSupabaseConfigured || isSubmitting}>
            {isSubmitting ? '확인 중...' : isSignUp ? '회원가입' : '로그인'}
          </button>
        </form>

        <p className="auth-switch">
          {isSignUp ? '이미 계정이 있나요?' : '처음 방문하셨나요?'}
          <button type="button" onClick={changeMode}>{isSignUp ? '로그인' : '회원가입'}</button>
        </p>
      </section>
    </main>
  )
}

type WeeklyTotal = { label: string; income: number; expense: number }
type CategoryTotal = [string, number]

function PageHeading({
  eyebrow,
  title,
  subtitle,
  monthLabel,
  onChangeMonth,
  onAdd,
}: {
  eyebrow: string
  title: ReactNode
  subtitle: string
  monthLabel: string
  onChangeMonth: (offset: number) => void
  onAdd: () => void
}) {
  return (
    <section className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      <div className="heading-actions">
        <div className="month-picker" aria-label="조회 월">
          <button type="button" aria-label="이전 달" onClick={() => onChangeMonth(-1)}><Icon name="chevron-left" size={17} /></button>
          <span>{monthLabel}</span>
          <button type="button" aria-label="다음 달" onClick={() => onChangeMonth(1)}><Icon name="chevron-right" size={17} /></button>
        </div>
        <button type="button" className="primary-button" onClick={onAdd}><Icon name="plus" size={18} /> 내역 추가</button>
      </div>
    </section>
  )
}

function SummaryCards({
  income,
  expenses,
  balance,
  transactionCount,
  incomeCount,
  expenseCount,
}: {
  income: number
  expenses: number
  balance: number
  transactionCount: number
  incomeCount: number
  expenseCount: number
}) {
  return (
    <section className="summary-grid" aria-label="월간 요약">
      <article className="summary-card balance-card">
        <div className="summary-top"><span>이번 달 잔액</span><span className="summary-icon lavender"><Icon name="wallet" size={17} /></span></div>
        <strong className="summary-value">₩{formatCurrency(balance)}</strong>
        <div className="summary-foot"><span className={balance >= 0 ? 'positive' : 'negative'}>{balance >= 0 ? '차곡차곡 쌓이는 중' : '지출이 수입보다 많아요'}</span><span>수입 - 지출</span></div>
      </article>
      <article className="summary-card">
        <div className="summary-top"><span>이번 달 수입</span><span className="summary-icon mint"><Icon name="arrow-down" size={17} /></span></div>
        <strong className="summary-value">₩{formatCurrency(income)}</strong>
        <div className="summary-foot"><span className="positive">들어온 돈</span><span>{incomeCount}건</span></div>
      </article>
      <article className="summary-card">
        <div className="summary-top"><span>이번 달 지출</span><span className="summary-icon peach"><Icon name="arrow-up" size={17} /></span></div>
        <strong className="summary-value">₩{formatCurrency(expenses)}</strong>
        <div className="summary-foot"><span className="muted">나간 돈</span><span>{expenseCount}건</span></div>
      </article>
      <article className="summary-card">
        <div className="summary-top"><span>기록한 내역</span><span className="summary-icon blue"><Icon name="receipt" size={17} /></span></div>
        <strong className="summary-value">{transactionCount}<small>건</small></strong>
        <div className="summary-foot"><span className="muted">꾸준히 기록 중이에요</span><span>이번 달</span></div>
      </article>
    </section>
  )
}

function WeeklyChart({ weeklyTotals }: { weeklyTotals: WeeklyTotal[] }) {
  const chartMax = Math.max(...weeklyTotals.flatMap((week) => [week.income, week.expense]), 1)

  return (
    <article className="panel trend-panel">
      <div className="panel-heading">
        <div><h2>수입과 지출</h2><p>주차별 흐름을 한눈에 확인해요.</p></div>
        <div className="chart-legend"><span><i className="legend-income" />수입</span><span><i className="legend-expense" />지출</span></div>
      </div>
      <div className="chart-area" role="img" aria-label="주차별 수입과 지출 막대 그래프">
        <div className="chart-y-labels"><span>₩{formatCurrency(Math.round(chartMax))}</span><span>₩{formatCurrency(Math.round(chartMax / 2))}</span><span>₩0</span></div>
        <div className="chart-columns">
          {weeklyTotals.map((week) => (
            <div className="chart-column" key={week.label}>
              <div className="bar-pair">
                <div className="bar income-bar" style={{ height: `${Math.max((week.income / chartMax) * 100, week.income ? 5 : 2)}%` }} title={`수입 ₩${formatCurrency(week.income)}`} />
                <div className="bar expense-bar" style={{ height: `${Math.max((week.expense / chartMax) * 100, week.expense ? 5 : 2)}%` }} title={`지출 ₩${formatCurrency(week.expense)}`} />
              </div>
              <span className="chart-x-label">{week.label}</span>
            </div>
          ))}
        </div>
      </div>
    </article>
  )
}

function CategoryBreakdown({
  categories,
  expenses,
}: {
  categories: CategoryTotal[]
  expenses: number
}) {
  return (
    <article className="panel category-panel">
      <div className="panel-heading">
        <div><h2>어디에 썼을까요?</h2><p>지출이 많은 카테고리예요.</p></div>
        <span className="mini-period">이번 달</span>
      </div>
      {categories.length ? (
        <div className="category-list">
          {categories.map(([category, amount], index) => (
            <div className="category-row" key={category}>
              <span className={`category-icon category-${index % 4}`}><Icon name={categoryIcon(category)} size={16} /></span>
              <span className="category-name">{category}</span>
              <div className="category-meter"><span style={{ width: `${Math.max((amount / expenses) * 100, 4)}%` }} /></div>
              <strong>₩{formatCurrency(amount)}</strong>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-chart">아직 지출 내역이 없어요.</div>
      )}
      <div className="category-total"><span>총 지출</span><strong>₩{formatCurrency(expenses)}</strong></div>
    </article>
  )
}

function TransactionRows({
  transactions,
  onDelete,
}: {
  transactions: Transaction[]
  onDelete: (id: string) => void
}) {
  if (!transactions.length) {
    return (
      <div className="empty-list">
        <span className="empty-list-icon"><Icon name="receipt" size={22} /></span>
        <strong>내역이 없어요</strong>
        <span>검색어를 바꾸거나 새 내역을 추가해 보세요.</span>
      </div>
    )
  }

  return (
    <div className="transaction-list">
      {transactions.map((transaction) => (
        <article className="transaction-row" key={transaction.id}>
          <span className={`transaction-icon ${transaction.type}`}><Icon name={categoryIcon(transaction.category)} size={18} /></span>
          <div className="transaction-main"><strong>{transaction.title}</strong><span>{transaction.category}</span></div>
          <span className="transaction-date">{formatDate(transaction.date)}</span>
          <strong className={`transaction-amount ${transaction.type}`}>
            {transaction.type === 'income' ? '+' : '-'}₩{formatCurrency(transaction.amount)}
          </strong>
          <button className="delete-button" type="button" aria-label={`${transaction.title} 내역 삭제`} onClick={() => onDelete(transaction.id)}><Icon name="close" size={16} /></button>
        </article>
      ))}
    </div>
  )
}

function DashboardPage({
  monthLabel,
  onChangeMonth,
  onAdd,
  summary,
  weeklyTotals,
  categories,
  expenses,
  transactions,
  onDelete,
}: {
  monthLabel: string
  onChangeMonth: (offset: number) => void
  onAdd: () => void
  summary: { income: number; expenses: number; balance: number; transactionCount: number; incomeCount: number; expenseCount: number }
  weeklyTotals: WeeklyTotal[]
  categories: CategoryTotal[]
  expenses: number
  transactions: Transaction[]
  onDelete: (id: string) => void
}) {
  return (
    <>
      <PageHeading eyebrow="MY MONEY, MY WAY" title={<>좋은 아침이에요 <span className="wave">✦</span></>} subtitle="오늘도 차근차근, 나의 소비를 살펴봐요." monthLabel={monthLabel} onChangeMonth={onChangeMonth} onAdd={onAdd} />
      <SummaryCards {...summary} />
      <section className="insights-grid">
        <WeeklyChart weeklyTotals={weeklyTotals} />
        <CategoryBreakdown categories={categories.slice(0, 4)} expenses={expenses} />
      </section>
      <section className="panel transactions-panel">
        <div className="transactions-heading">
          <div><h2>최근 거래 내역</h2><p>{monthLabel}에 기록한 내역이에요.</p></div>
          <Link className="text-link" to="/transactions">전체 내역 보기 <span>→</span></Link>
        </div>
        <TransactionRows transactions={transactions.slice(0, 5)} onDelete={onDelete} />
      </section>
    </>
  )
}

function TransactionsPage({
  monthLabel,
  onChangeMonth,
  onAdd,
  transactions,
  onDelete,
}: {
  monthLabel: string
  onChangeMonth: (offset: number) => void
  onAdd: () => void
  transactions: Transaction[]
  onDelete: (id: string) => void
}) {
  const [activeFilter, setActiveFilter] = useState<'all' | TransactionType>('all')
  const [query, setQuery] = useState('')
  const filteredTransactions = useMemo(
    () => transactions
      .filter((transaction) => activeFilter === 'all' || transaction.type === activeFilter)
      .filter((transaction) => `${transaction.title} ${transaction.category}`.toLowerCase().includes(query.trim().toLowerCase())),
    [transactions, activeFilter, query],
  )

  return (
    <>
      <PageHeading eyebrow="YOUR TRANSACTIONS" title="거래 내역" subtitle="수입과 지출을 날짜별로 모아봤어요." monthLabel={monthLabel} onChangeMonth={onChangeMonth} onAdd={onAdd} />
      <section className="panel transactions-panel full-transactions-panel">
        <div className="transactions-heading">
          <div><h2>전체 내역</h2><p>{monthLabel}에 기록한 내역이에요.</p></div>
          <label className="search-field">
            <Icon name="search" size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="내역 검색" aria-label="내역 검색" />
            {query && <button type="button" aria-label="검색어 지우기" onClick={() => setQuery('')}><Icon name="close" size={15} /></button>}
          </label>
        </div>
        <div className="transaction-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="거래 유형 필터">
            {(['all', 'income', 'expense'] as const).map((filter) => (
              <button
                className={activeFilter === filter ? 'filter-tab selected' : 'filter-tab'}
                key={filter}
                type="button"
                role="tab"
                aria-selected={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
              >
                {filter === 'all' ? '전체' : filter === 'income' ? '수입' : '지출'}
              </button>
            ))}
          </div>
          <span className="result-count">총 {filteredTransactions.length}건</span>
        </div>
        <TransactionRows transactions={filteredTransactions} onDelete={onDelete} />
      </section>
    </>
  )
}

function InsightsPage({
  monthLabel,
  onChangeMonth,
  onAdd,
  summary,
  weeklyTotals,
  categories,
  expenses,
}: {
  monthLabel: string
  onChangeMonth: (offset: number) => void
  onAdd: () => void
  summary: { income: number; expenses: number; balance: number; transactionCount: number; incomeCount: number; expenseCount: number }
  weeklyTotals: WeeklyTotal[]
  categories: CategoryTotal[]
  expenses: number
}) {
  const topCategory = categories[0]
  const averageExpense = summary.expenseCount ? Math.round(expenses / summary.expenseCount) : 0
  const savingsRate = summary.income ? Math.round((summary.balance / summary.income) * 100) : 0
  const largestWeekExpense = Math.max(...weeklyTotals.map((week) => week.expense), 1)

  return (
    <>
      <PageHeading eyebrow="YOUR MONEY INSIGHTS" title="소비 분석" subtitle="이번 달 돈의 흐름과 소비 습관을 확인해요." monthLabel={monthLabel} onChangeMonth={onChangeMonth} onAdd={onAdd} />
      <section className="analysis-kpis" aria-label="소비 분석 요약">
        <article className="analysis-kpi featured-analysis-kpi">
          <span className="analysis-kpi-label">가장 많이 쓴 카테고리</span>
          <div className="analysis-kpi-main">
            <span className="category-icon category-0"><Icon name={topCategory ? categoryIcon(topCategory[0]) : 'receipt'} size={18} /></span>
            <strong>{topCategory?.[0] ?? '기록 없음'}</strong>
          </div>
          <span className="analysis-kpi-detail">{topCategory ? `₩${formatCurrency(topCategory[1])} · 전체 지출의 ${expenses ? Math.round((topCategory[1] / expenses) * 100) : 0}%` : '지출을 기록하면 분석을 보여드려요.'}</span>
        </article>
        <article className="analysis-kpi">
          <span className="analysis-kpi-label">건당 평균 지출</span>
          <strong className="analysis-kpi-value">₩{formatCurrency(averageExpense)}</strong>
          <span className="analysis-kpi-detail">지출 {summary.expenseCount}건 기준</span>
        </article>
        <article className="analysis-kpi">
          <span className="analysis-kpi-label">수입 대비 잔액</span>
          <strong className={`analysis-kpi-value ${savingsRate < 0 ? 'negative' : 'positive'}`}>{summary.income ? `${savingsRate}%` : '—'}</strong>
          <span className="analysis-kpi-detail">{summary.income ? `이번 달 잔액 ₩${formatCurrency(summary.balance)}` : '수입을 기록하면 계산돼요.'}</span>
        </article>
      </section>
      <div className="analysis-layout">
        <section className="panel weekly-breakdown-panel">
          <div className="panel-heading">
            <div><h2>주차별 지출 흐름</h2><p>이번 달 어느 시기에 지출이 많았는지 확인해요.</p></div>
            <span className="mini-period">총 ₩{formatCurrency(expenses)}</span>
          </div>
          <div className="weekly-breakdown-list">
            {weeklyTotals.map((week) => (
              <div className="weekly-breakdown-row" key={week.label}>
                <span className="weekly-breakdown-label">{week.label}</span>
                <div className="weekly-breakdown-meter"><span style={{ width: `${(week.expense / largestWeekExpense) * 100}%` }} /></div>
                <strong>₩{formatCurrency(week.expense)}</strong>
                <span className="weekly-breakdown-share">{expenses ? Math.round((week.expense / expenses) * 100) : 0}%</span>
              </div>
            ))}
          </div>
          <div className="analysis-note">
            <span className="analysis-note-icon"><Icon name="chart" size={16} /></span>
            <p>{topCategory ? <><strong>{topCategory[0]}</strong> 카테고리 지출이 가장 커요. 작은 지출도 꾸준히 확인해 보세요.</> : '내역을 추가하면 주차별 소비 흐름을 분석해 드려요.'}</p>
          </div>
        </section>

        <section className="panel category-detail-panel">
          <div className="panel-heading">
            <div><h2>카테고리별 지출</h2><p>어디에 가장 많이 썼는지 확인해요.</p></div>
            <span className="mini-period">{categories.length}개</span>
          </div>
          {categories.length ? (
            <div className="category-detail-list">
              {categories.map(([category, amount], index) => (
                <div className="category-detail-row" key={category}>
                  <span className={`category-icon category-${index % 4}`}><Icon name={categoryIcon(category)} size={17} /></span>
                  <div className="category-detail-info"><strong>{category}</strong><span>{expenses ? Math.round((amount / expenses) * 100) : 0}%</span></div>
                  <div className="category-meter"><span style={{ width: `${expenses ? (amount / expenses) * 100 : 0}%` }} /></div>
                  <strong className="category-detail-amount">₩{formatCurrency(amount)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-chart">분석할 지출 내역이 아직 없어요.</div>
          )}
        </section>
      </div>
    </>
  )
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const [authError, setAuthError] = useState('')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [legacyTransactions, setLegacyTransactions] = useState<Transaction[]>([])
  const [isImportingLegacy, setIsImportingLegacy] = useState(false)
  const [transactionsLoading, setTransactionsLoading] = useState(true)
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [storageError, setStorageError] = useState('')
  const [newType, setNewType] = useState<TransactionType>('expense')
  const [today] = useState(() => localDate(new Date()))
  const userId = session?.user.id

  useEffect(() => {
    if (!supabase) return

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setAuthError('')
      setStorageError('')
      setAuthLoading(false)
      setTransactionsLoading(Boolean(nextSession))
    })

    void supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) setAuthError(`로그인 상태를 확인하지 못했어요: ${error.message}`)
        setSession(data.session)
        setAuthLoading(false)
        setTransactionsLoading(Boolean(data.session))
      })
      .catch((error: unknown) => {
        if (!active) return
        setAuthError(error instanceof Error ? error.message : '로그인 상태를 확인하지 못했어요.')
        setAuthLoading(false)
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!userId || !supabase) return
    const client = supabase

    let active = true

    async function loadUserTransactions() {
      try {
        const { data, error } = await client
          .from('transactions')
          .select('id, title, category, amount, date, type')
          .eq('user_id', userId)
          .order('date', { ascending: false })

        if (error) {
          if (active) {
            setLegacyTransactions([])
            setStorageError(`내역을 불러오지 못했어요: ${error.message}`)
          }
          return
        }

        if (active) {
          const userTransactions = (data ?? []).map(toTransaction)
          setTransactions(userTransactions)
          if (userTransactions.length === 0) {
            const legacy = loadLegacyTransactions()
            setLegacyTransactions(legacy.transactions)
            if (legacy.error) setStorageError(legacy.error)
          } else {
            setLegacyTransactions([])
          }
        }
      } catch (error) {
        if (active) {
          setLegacyTransactions([])
          setStorageError(error instanceof Error ? `내역을 불러오지 못했어요: ${error.message}` : '내역을 불러오지 못했어요.')
        }
      } finally {
        if (active) setTransactionsLoading(false)
      }
    }

    void loadUserTransactions()
    return () => {
      active = false
    }
  }, [userId])

  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
  const monthTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.date.startsWith(monthKey)),
    [transactions, monthKey],
  )
  const income = monthTransactions
    .filter((transaction) => transaction.type === 'income')
    .reduce((sum, transaction) => sum + transaction.amount, 0)
  const expenses = monthTransactions
    .filter((transaction) => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0)
  const balance = income - expenses

  const sortedTransactions = useMemo(
    () => [...monthTransactions].sort((a, b) => b.date.localeCompare(a.date)),
    [monthTransactions],
  )

  const expenseByCategory = useMemo(() => {
    const totals = new Map<string, number>()
    monthTransactions
      .filter((transaction) => transaction.type === 'expense')
      .forEach((transaction) => totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount))
    return [...totals.entries()].sort((a, b) => b[1] - a[1])
  }, [monthTransactions])

  const weeklyTotals = useMemo(() => {
    const weeks = [
      { label: '1주', income: 0, expense: 0 },
      { label: '2주', income: 0, expense: 0 },
      { label: '3주', income: 0, expense: 0 },
      { label: '4주', income: 0, expense: 0 },
    ]
    monthTransactions.forEach((transaction) => {
      const day = Number(transaction.date.slice(-2))
      const week = Math.min(Math.floor((day - 1) / 7), 3)
      weeks[week][transaction.type] += transaction.amount
    })
    return weeks
  }, [monthTransactions])
  const monthLabel = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long' }).format(month)

  function changeMonth(offset: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1))
  }

  function addTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const amount = Number(formData.get('amount'))
    const title = String(formData.get('title')).trim()
    if (!title || !Number.isFinite(amount) || amount <= 0 || !userId || !supabase) return
    const client = supabase

    const category = String(formData.get('category'))
    const date = String(formData.get('date'))
    void (async () => {
      try {
        const { data, error } = await client
          .from('transactions')
          .insert({ user_id: userId, title, category, amount, date, type: newType })
          .select('id, title, category, amount, date, type')
          .single()

        if (error) {
          setStorageError(`내역을 저장하지 못했어요: ${error.message}`)
          return
        }

        const transaction = toTransaction(data)
        setTransactions((current) => [transaction, ...current])
        setStorageError('')
        setMonth(new Date(`${transaction.date}T00:00:00`))
        setIsModalOpen(false)
      } catch (error) {
        setStorageError(error instanceof Error ? `내역을 저장하지 못했어요: ${error.message}` : '내역을 저장하지 못했어요.')
      }
    })()
  }

  function deleteTransaction(id: string) {
    if (!userId || !supabase) return
    const client = supabase
    void (async () => {
      try {
        const { error } = await client
          .from('transactions')
          .delete()
          .eq('id', id)
          .eq('user_id', userId)

        if (error) {
          setStorageError(`내역을 삭제하지 못했어요: ${error.message}`)
          return
        }

        setTransactions((current) => current.filter((transaction) => transaction.id !== id))
        setStorageError('')
      } catch (error) {
        setStorageError(error instanceof Error ? `내역을 삭제하지 못했어요: ${error.message}` : '내역을 삭제하지 못했어요.')
      }
    })()
  }

  function importLegacyTransactions() {
    if (!userId || !supabase || legacyTransactions.length === 0 || isImportingLegacy) return
    const client = supabase
    const rows = legacyTransactions.map(({ title, category, amount, date, type }) => ({
      user_id: userId,
      title,
      category,
      amount,
      date,
      type,
    }))
    setIsImportingLegacy(true)

    void (async () => {
      try {
        const { data, error } = await client
          .from('transactions')
          .insert(rows)
          .select('id, title, category, amount, date, type')

        if (error) {
          setStorageError(`기존 내역을 가져오지 못했어요: ${error.message}`)
          return
        }
        if (!data || data.length !== rows.length) {
          setStorageError('가져온 내역을 확인하지 못했어요. 브라우저에 남은 기록은 유지됩니다.')
          return
        }

        setTransactions((current) => [...data.map(toTransaction), ...current])
        setLegacyTransactions([])
        setStorageError('')
        try {
          localStorage.removeItem(LEGACY_STORAGE_KEY)
        } catch {
          setStorageError('내역은 가져왔지만 이 브라우저에 남은 이전 기록을 삭제하지 못했어요.')
        }
      } catch (error) {
        setStorageError(error instanceof Error ? `기존 내역을 가져오지 못했어요: ${error.message}` : '기존 내역을 가져오지 못했어요.')
      } finally {
        setIsImportingLegacy(false)
      }
    })()
  }

  async function signOut() {
    if (!supabase) return
    try {
      const { error } = await supabase.auth.signOut()
      if (error) setStorageError(`로그아웃하지 못했어요: ${error.message}`)
    } catch (error) {
      setStorageError(error instanceof Error ? `로그아웃하지 못했어요: ${error.message}` : '로그아웃하지 못했어요.')
    }
  }

  if (authLoading) {
    return <main className="auth-loading" role="status">계정 정보를 확인하고 있어요...</main>
  }

  if (!session) {
    return <AuthPage initialError={authError} />
  }

  if (transactionsLoading) {
    return <main className="auth-loading" role="status">나의 가계부를 불러오고 있어요...</main>
  }

  const displayName = typeof session.user.user_metadata.display_name === 'string'
    ? session.user.user_metadata.display_name
    : session.user.email?.split('@')[0] ?? '내 계정'

  return (
    <AppLayout
      userName={displayName}
      userEmail={session.user.email ?? ''}
      onLogout={signOut}
      legacyTransactions={legacyTransactions}
      onImportLegacy={importLegacyTransactions}
      isImportingLegacy={isImportingLegacy}
      monthLabel={monthLabel}
      changeMonth={changeMonth}
      openModal={() => setIsModalOpen(true)}
      summary={{
        income,
        expenses,
        balance,
        transactionCount: monthTransactions.length,
        incomeCount: monthTransactions.filter((item) => item.type === 'income').length,
        expenseCount: monthTransactions.filter((item) => item.type === 'expense').length,
      }}
      weeklyTotals={weeklyTotals}
      categories={expenseByCategory}
      expenses={expenses}
      transactions={sortedTransactions}
      onDelete={deleteTransaction}
      storageError={storageError}
      isModalOpen={isModalOpen}
      onCloseModal={() => setIsModalOpen(false)}
      onSubmit={addTransaction}
      newType={newType}
      setNewType={setNewType}
      today={today}
    />
  )
}

function AppLayout({
  userName,
  userEmail,
  onLogout,
  legacyTransactions,
  onImportLegacy,
  isImportingLegacy,
  monthLabel,
  changeMonth,
  openModal,
  summary,
  weeklyTotals,
  categories,
  expenses,
  transactions,
  onDelete,
  storageError,
  isModalOpen,
  onCloseModal,
  onSubmit,
  newType,
  setNewType,
  today,
}: {
  userName: string
  userEmail: string
  onLogout: () => void
  legacyTransactions: Transaction[]
  onImportLegacy: () => void
  isImportingLegacy: boolean
  monthLabel: string
  changeMonth: (offset: number) => void
  openModal: () => void
  summary: { income: number; expenses: number; balance: number; transactionCount: number; incomeCount: number; expenseCount: number }
  weeklyTotals: WeeklyTotal[]
  categories: CategoryTotal[]
  expenses: number
  transactions: Transaction[]
  onDelete: (id: string) => void
  storageError: string
  isModalOpen: boolean
  onCloseModal: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  newType: TransactionType
  setNewType: (type: TransactionType) => void
  today: string
}) {
  const location = useLocation()
  const pageTitles: Record<string, string> = {
    '/': '대시보드',
    '/transactions': '거래 내역',
    '/insights': '소비 분석',
  }
  const pageTitle = pageTitles[location.pathname] ?? pageTitles['/']

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="하루 가계부 홈">
          <span className="brand-mark"><Icon name="wallet" size={21} /></span>
          <span>하루<span className="brand-light">가계부</span></span>
        </Link>

        <div className="sidebar-label">메뉴</div>
        <nav className="sidebar-nav" aria-label="주 메뉴">
          <NavLink end className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/"><Icon name="grid" />대시보드</NavLink>
          <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/transactions"><Icon name="receipt" />거래 내역</NavLink>
          <NavLink className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} to="/insights"><Icon name="chart" />소비 분석</NavLink>
        </nav>

        <div className="sidebar-bottom">
          <div className="tip-card">
            <div className="tip-icon"><Icon name="wallet" size={18} /></div>
            <p className="tip-title">오늘도 기록해요</p>
            <p className="tip-copy">작은 기록이 모여<br />건강한 소비 습관이 돼요.</p>
            <button type="button" className="tip-button" onClick={openModal}>내역 추가하기 <span>→</span></button>
          </div>
          <div className="profile-button">
            <span className="avatar">{userName.slice(0, 1)}</span>
            <span className="profile-copy"><strong>{userName}</strong><small>{userEmail}</small></span>
          </div>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div className="breadcrumb">나의 공간 <span>/</span> <strong>{pageTitle}</strong></div>
          <div className="topbar-account">
            <span className="topbar-date"><span className="status-dot" /> 나의 소비 기록</span>
            <span className="account-email">{userEmail}</span>
            <button type="button" className="logout-button" onClick={onLogout}>로그아웃</button>
          </div>
        </header>

        <div className="page-content">
          {storageError && <p className="storage-alert" role="status">{storageError}</p>}
          {legacyTransactions.length > 0 && (
            <section className="legacy-import" aria-live="polite">
              <div>
                <strong>이전 브라우저 기록 {legacyTransactions.length}건을 찾았어요</strong>
                <p>현재 계정으로 가져오면 이 계정에서만 확인할 수 있어요. 가져온 뒤 브라우저의 이전 기록은 삭제됩니다.</p>
              </div>
              <button type="button" className="legacy-import-button" onClick={onImportLegacy} disabled={isImportingLegacy}>
                {isImportingLegacy ? '가져오는 중...' : '내 계정으로 가져오기'}
              </button>
            </section>
          )}
          <Routes>
            <Route path="/" element={<DashboardPage monthLabel={monthLabel} onChangeMonth={changeMonth} onAdd={openModal} summary={summary} weeklyTotals={weeklyTotals} categories={categories} expenses={expenses} transactions={transactions} onDelete={onDelete} />} />
            <Route path="/transactions" element={<TransactionsPage monthLabel={monthLabel} onChangeMonth={changeMonth} onAdd={openModal} transactions={transactions} onDelete={onDelete} />} />
            <Route path="/insights" element={<InsightsPage monthLabel={monthLabel} onChangeMonth={changeMonth} onAdd={openModal} summary={summary} weeklyTotals={weeklyTotals} categories={categories} expenses={expenses} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <footer className="page-footer">나를 위한 작은 기록, <strong>하루가계부</strong></footer>
        </div>
      </main>

      {isModalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseModal() }}>
          <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div><p className="eyebrow">NEW TRANSACTION</p><h2 id="modal-title">내역 추가하기</h2></div>
              <button type="button" className="modal-close" aria-label="닫기" onClick={onCloseModal}><Icon name="close" /></button>
            </div>
            <form onSubmit={onSubmit}>
              <div className="type-switch" role="group" aria-label="거래 유형">
                <button type="button" className={newType === 'expense' ? 'type-option active expense-option' : 'type-option'} onClick={() => setNewType('expense')}><Icon name="arrow-up" size={17} /> 지출</button>
                <button type="button" className={newType === 'income' ? 'type-option active income-option' : 'type-option'} onClick={() => setNewType('income')}><Icon name="arrow-down" size={17} /> 수입</button>
              </div>
              <label className="form-label">내역 이름<input name="title" placeholder="예: 점심 식사" required maxLength={40} autoFocus /></label>
              <div className="form-row">
                <label className="form-label">금액<div className="amount-input"><span>₩</span><input name="amount" type="number" min="1" step="1" placeholder="0" required /></div></label>
                <label className="form-label">날짜<input name="date" type="date" defaultValue={today} required /></label>
              </div>
              <label className="form-label">카테고리<select name="category" key={newType}>{(newType === 'expense' ? expenseCategories : incomeCategories).map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
              <div className="modal-actions"><button type="button" className="secondary-button" onClick={onCloseModal}>취소</button><button type="submit" className="primary-button">내역 저장하기</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
