"use client"

import Link from "next/link"
import { Book } from "lucide-react"

export function Navbar() {
  return (
    <header className="border-b bg-background">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link href="/" className="flex items-center space-x-2">
          <Book className="h-8 w-8 text-blue-600" />
          <span className="text-2xl font-bold">ZTP AI Native Platform</span>
        </Link>

        <nav className="flex items-center space-x-6">
          <Link href="/knowledge-base" className="text-gray-600 hover:text-gray-900">
            知识库
          </Link>
          <Link href="/dashboard" className="text-gray-600 hover:text-gray-900">
            管理面板
          </Link>
          <Link href="/analysis/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm">
            新建分析
          </Link>
        </nav>
      </div>
    </header>
  )
}