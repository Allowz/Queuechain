'use client';

import Link from 'next/link';
import { QrCode, Users, ShieldCheck, LayoutDashboard, ArrowRight } from 'lucide-react';

const portals = [
  {
    href: '/customer',
    title: 'Customer Portal',
    description: 'Join a queue, track your position, and verify on-chain.',
    icon: Users,
    color: 'bg-blue-500',
  },
  {
    href: '/staff',
    title: 'Staff Portal',
    description: 'Manage queues, call next tickets, and serve customers.',
    icon: LayoutDashboard,
    color: 'bg-green-500',
  },
  {
    href: '/admin',
    title: 'Admin Dashboard',
    description: 'Monitor all locations, manage queues, and view analytics.',
    icon: ShieldCheck,
    color: 'bg-purple-500',
  },
];

export default function HomePage() {
  return (
    <div>
      <div className="text-center py-16">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-6">
          <QrCode className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
          QueueChain
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Fair Queue Management on Monad Blockchain.
          Transparent, verifiable, and efficient queue handling for modern businesses.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {portals.map((portal) => {
          const Icon = portal.icon;
          return (
            <Link
              key={portal.href}
              href={portal.href}
              className="group bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all hover:-translate-y-0.5"
            >
              <div className={`w-12 h-12 ${portal.color} rounded-xl flex items-center justify-center mb-4`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">{portal.title}</h2>
              <p className="text-sm text-gray-600 mb-4">{portal.description}</p>
              <span className="inline-flex items-center text-sm font-medium text-blue-600 group-hover:gap-2 transition-all">
                Enter <ArrowRight className="w-4 h-4 ml-1" />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="text-center mt-16 pb-8">
        <p className="text-sm text-gray-400">
          Powered by Monad blockchain &middot; Transparent &amp; Fair
        </p>
      </div>
    </div>
  );
}
