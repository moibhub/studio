import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { Theme } from './features/Theme'

function App() {

  return (
    <div className="flex min-h-screen flex-col font-sans">
      <Navbar />

      <Theme />

      <Footer />
    </div>
  )
}

export default App
