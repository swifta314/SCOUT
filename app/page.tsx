import Link from 'next/link'
import { Users, Trophy } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900">
      {/* Header */}
      <header className="border-b border-navy-700/50 backdrop-blur-sm bg-navy-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-white tracking-tight">
            SCOUT
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 tracking-tight">
            Track & Field Recruiting,
            <span className="block text-orange-500 mt-2">Simplified</span>
          </h2>
          <p className="text-xl text-navy-200 max-w-2xl mx-auto">
            Connect talented high school athletes with the right college programs.
            Find your perfect match.
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Coach Card */}
          <Link href="/auth?role=coach" className="group">
            <div className="bg-navy-800/50 backdrop-blur-sm border-2 border-navy-700 rounded-2xl p-8 transition-all duration-300 hover:border-orange-500 hover:shadow-2xl hover:shadow-orange-500/20 hover:-translate-y-1">
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-orange-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-orange-500/20 transition-colors">
                  <Users className="w-10 h-10 text-orange-500" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">
                  I'm a Coach
                </h3>
                <p className="text-navy-300 mb-6">
                  Search and recruit talented high school athletes for your program
                </p>
                <div className="space-y-2 text-sm text-navy-400 text-left w-full">
                  <div className="flex items-start">
                    <span className="text-orange-500 mr-2">✓</span>
                    <span>Advanced athlete search and filtering</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-orange-500 mr-2">✓</span>
                    <span>Build and manage recruiting boards</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-orange-500 mr-2">✓</span>
                    <span>Export recruiting lists</span>
                  </div>
                </div>
                <div className="mt-8 px-6 py-3 bg-orange-500 text-white font-semibold rounded-lg group-hover:bg-orange-600 transition-colors">
                  Get Started
                </div>
              </div>
            </div>
          </Link>

          {/* Athlete Card */}
          <Link href="/auth?role=athlete" className="group">
            <div className="bg-navy-800/50 backdrop-blur-sm border-2 border-navy-700 rounded-2xl p-8 transition-all duration-300 hover:border-orange-500 hover:shadow-2xl hover:shadow-orange-500/20 hover:-translate-y-1">
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-orange-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-orange-500/20 transition-colors">
                  <Trophy className="w-10 h-10 text-orange-500" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">
                  I'm an Athlete
                </h3>
                <p className="text-navy-300 mb-6">
                  Find college programs that match your athletics and academics
                </p>
                <div className="space-y-2 text-sm text-navy-400 text-left w-full">
                  <div className="flex items-start">
                    <span className="text-orange-500 mr-2">✓</span>
                    <span>Discover programs that fit your goals</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-orange-500 mr-2">✓</span>
                    <span>Get personalized match scores</span>
                  </div>
                  <div className="flex items-start">
                    <span className="text-orange-500 mr-2">✓</span>
                    <span>Contact templates for coaches</span>
                  </div>
                </div>
                <div className="mt-8 px-6 py-3 bg-orange-500 text-white font-semibold rounded-lg group-hover:bg-orange-600 transition-colors">
                  Get Started
                </div>
              </div>
            </div>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-navy-700/50 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-center text-navy-400 text-sm">
            © 2024 SCOUT. Elite recruiting for track & field.
          </p>
        </div>
      </footer>
    </div>
  )
}
