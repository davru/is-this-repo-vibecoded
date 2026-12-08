import { Footer } from './components/Footer.tsx'
import { Header } from './components/Header.tsx'
import { Home } from './components/Home.tsx'
import { Methodology } from './components/Methodology.tsx'
import { NotFound } from './components/NotFound.tsx'
import { ReportPage } from './components/ReportPage.tsx'
import { useRoute } from './lib/router.ts'

export function App() {
  const route = useRoute()
  return (
    <div className="min-h-screen bg-white transition-colors dark:bg-black">
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <Header route={route} />
        {route.page === 'home' && <Home />}
        {route.page === 'report' && <ReportPage key={route.repo.toLowerCase()} repo={route.repo} />}
        {route.page === 'methodology' && <Methodology />}
        {route.page === 'not-found' && <NotFound />}
        <Footer />
      </div>
    </div>
  )
}
