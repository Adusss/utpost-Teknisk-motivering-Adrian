import { render, screen } from '@testing-library/vue'
import { RouterLinkStub } from '@vue/test-utils'
import { useQuery } from '@urql/vue'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import HomeView from './HomeView.vue'

// urql mockas: testet ska inte göra några riktiga GraphQL-anrop.
vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))

// REST-delarna (useGet) mockas också, så att bara urql-delen styr vad som visas.
vi.mock('@/composables/fetch.js', async () => {
  const { ref } = await vi.importActual<typeof import('vue')>('vue')
  return {
    useGet: () => ({ data: ref([]), isLoading: ref(false), error: ref(null) }),
  }
})

function mockQuery(state: { data?: unknown; fetching?: boolean; error?: { message: string } }) {
  vi.mocked(useQuery).mockReturnValue({
    data: ref(state.data),
    fetching: ref(state.fetching ?? false),
    error: ref(state.error),
  } as unknown as ReturnType<typeof useQuery>)
}

function renderHome() {
  return render(HomeView, { global: { stubs: { RouterLink: RouterLinkStub } } })
}

const guide = {
  id: '1',
  slug: 'kungsleden',
  title: 'Kungsleden',
  region: 'Lappland',
  difficulty: 'medium',
  length_km: 105,
  body_html: '<p>En lång vandring.</p>',
  hero_image: null,
  published: true,
  updated_at: '2026-01-01T00:00:00Z',
}

describe('HomeView – populäraste guiderna via urql', () => {
  beforeEach(() => {
    vi.mocked(useQuery).mockReset()
  })

  it('visar Loading... medan frågan hämtas', () => {
    mockQuery({ fetching: true })
    renderHome()
    expect(screen.getByText('Loading...')).toBeTruthy()
  })

  it('visar felet när frågan misslyckas', () => {
    mockQuery({ error: { message: 'Nätverksfel' } })
    renderHome()
    expect(screen.getByRole('alert').textContent).toContain('Nätverksfel')
  })

  it('visar guiderna från svaret', () => {
    mockQuery({ data: { popularGuides: [guide] } })
    renderHome()
    expect(screen.getByText('Kungsleden')).toBeTruthy()
    expect(screen.queryByText('Loading...')).toBeNull()
  })
})
