import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, Link, RouterProvider } from 'react-router'
import { Toaster, toast } from 'sonner'
import { ApiError, errorMessage } from './api/errors'
import { StaffAuthProvider } from './components/auth/StaffAuthProvider'
import { AppLayout } from './components/layout/AppLayout'
import { StateMessage } from './components/ui/StateMessage'
import { LiveUpdatesProvider } from './hooks/liveUpdates'
import { BoardPage } from './pages/BoardPage'
import { HistoryPage } from './pages/HistoryPage'
import { JoinPage } from './pages/JoinPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1_000,
      // Retry network blips, but not 4xx answers: asking again won't change them.
      retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
    },
  },
  // One place for write errors: every failed action shows the backend's message.
  // 401s are left to the staff sign-in dialog, and a mutation can opt out with meta.silent.
  mutationCache: new MutationCache({
    onError: (error, _vars, _ctx, mutation) => {
      if (mutation.meta?.silent || (error instanceof ApiError && error.isUnauthorized)) return
      toast.error(errorMessage(error))
    },
  }),
})

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <BoardPage /> },
      { path: 'join', element: <JoinPage /> },
      { path: 'history', element: <HistoryPage /> },
      {
        path: '*',
        element: (
          <StateMessage title="Page not found" action={<Link to="/" className="text-sm font-medium underline underline-offset-4">Go to the line board</Link>}>
            This address doesn't match any screen.
          </StateMessage>
        ),
      },
    ],
  },
])

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LiveUpdatesProvider>
        <StaffAuthProvider>
          <RouterProvider router={router} />
          <Toaster position="bottom-right" richColors closeButton toastOptions={{ className: 'font-sans' }} />
        </StaffAuthProvider>
      </LiveUpdatesProvider>
    </QueryClientProvider>
  )
}
