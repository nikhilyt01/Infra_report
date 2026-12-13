'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import {
  BarChart3,
  CheckCircle,
  Building,
  Camera,
  Map,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  Activity,
  MapPin,
  Clock,
  Users,
  Sparkles,
  FileText,
  Radio,
} from 'lucide-react';

export default function HomePage() {
  const t = useTranslations('Home');
  const params = useParams();
  const locale = (params?.locale as string) || 'en';
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground">
      <Navbar />

      {/* Floating Language Switcher */}
      <div className="fixed top-20 right-4 z-40">
        <LanguageSwitcher />
      </div>

      {/* Hero Section */}
      <section className="relative pt-10 pb-16 sm:pt-16 sm:pb-24 overflow-hidden border-b border-border/60 bg-gradient-to-b from-blue-50/70 via-background to-background">
        {/* Subtle decorative background grid & glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] opacity-40 [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,#000_65%,transparent_100%)]"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary/10 border border-primary/20 text-primary">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t('title')}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.1]">
                {t('subtitle')}
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto lg:mx-0">
                {t('description')}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-1">
                <Link href={`/${locale}/reports/new`} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto px-7 h-12 text-sm sm:text-base font-semibold shadow-md shadow-primary/20 flex items-center justify-center gap-2 rounded-xl"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{t('getStarted')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>

                <Link href={`/${locale}/map`} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto px-6 h-12 text-sm sm:text-base font-semibold flex items-center justify-center gap-2 rounded-xl bg-card"
                  >
                    <Map className="w-4 h-4 text-primary" />
                    <span>{t('exploreMap')}</span>
                  </Button>
                </Link>

                {!user && (
                  <Link href={`/${locale}/login`} className="w-full sm:w-auto">
                    <Button
                      size="lg"
                      variant="ghost"
                      className="w-full sm:w-auto px-5 h-12 text-sm font-semibold text-muted-foreground hover:text-foreground rounded-xl"
                    >
                      {t('signIn')}
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {/* Right: Modern Live Civic Telemetry Preview Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xl shadow-slate-900/5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {t('preview.badge')}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 border border-amber-500/30">
                    {t('preview.sla')}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('preview.ward')}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-foreground">
                    {t('preview.ticketTitle')}
                  </h2>
                </div>

                {/* Progress bar preview */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">{t('preview.status')}</span>
                    <span className="font-bold text-primary">75%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-blue-600 to-indigo-500" />
                  </div>
                </div>

                {/* Verification chips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div className="flex items-center gap-2 rounded-xl bg-secondary/70 border border-border/70 px-3 py-2.5">
                    <Radio className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-semibold text-foreground">{t('preview.gps')}</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-secondary/70 border border-border/70 px-3 py-2.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-foreground">{t('preview.signoff')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Metric Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-14 sm:mt-16">
            {[
              { value: '10K+', label: t('stats.reports'), icon: BarChart3, accent: 'text-blue-600 bg-blue-500/10' },
              { value: '85%', label: t('stats.resolved'), icon: CheckCircle, accent: 'text-emerald-600 bg-emerald-500/10' },
              { value: '50+', label: t('stats.cities'), icon: Building, accent: 'text-indigo-600 bg-indigo-500/10' },
              { value: '24/7', label: t('stats.support'), icon: Activity, accent: 'text-amber-600 bg-amber-500/10' },
            ].map((stat, index) => (
              <div
                key={index}
                className="bg-card border border-border rounded-2xl p-5 shadow-xs flex items-center gap-4 hover:border-primary/40 hover:shadow-sm transition-all"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${stat.accent}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground leading-none">
                    {stat.value}
                  </div>
                  <div className="text-xs text-muted-foreground font-medium mt-1 truncate">
                    {stat.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 sm:py-24 bg-secondary/35 border-b border-border/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-12 sm:mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              {t('howItWorks.title')}
            </h2>
            <p className="text-base text-muted-foreground max-w-xl mx-auto">
              {t('howItWorks.subtitle')}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {[
              {
                step: '01',
                title: t('howItWorks.step1.title'),
                desc: t('howItWorks.step1.description'),
                icon: Camera,
              },
              {
                step: '02',
                title: t('howItWorks.step2.title'),
                desc: t('howItWorks.step2.description'),
                icon: Users,
              },
              {
                step: '03',
                title: t('howItWorks.step3.title'),
                desc: t('howItWorks.step3.description'),
                icon: CheckCircle,
              },
            ].map((item, index) => (
              <Card
                key={index}
                className="border border-border bg-card shadow-xs hover:border-primary/50 hover:shadow-md transition-all rounded-2xl"
              >
                <CardContent className="p-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-secondary text-muted-foreground font-mono border border-border/70">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Key Features Bento Grid */}
      <section className="py-16 sm:py-24 border-b border-border/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-12 sm:mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              {t('featuresTitle')}
            </h2>
            <p className="text-base text-muted-foreground max-w-2xl mx-auto">
              {t('featuresSubtitle')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Map,
                title: t('features.map.title'),
                desc: t('features.map.description'),
                chip: 'bg-blue-500/10 text-blue-600',
              },
              {
                icon: TrendingUp,
                title: t('features.track.title'),
                desc: t('features.track.description'),
                chip: 'bg-indigo-500/10 text-indigo-600',
              },
              {
                icon: Camera,
                title: t('features.ai.title'),
                desc: t('features.ai.description'),
                chip: 'bg-violet-500/10 text-violet-600',
              },
              {
                icon: FileText,
                title: t('features.report.title'),
                desc: t('features.report.description'),
                chip: 'bg-sky-500/10 text-sky-600',
              },
              {
                icon: MapPin,
                title: t('features.gps.title'),
                desc: t('features.gps.description'),
                chip: 'bg-emerald-500/10 text-emerald-600',
              },
              {
                icon: Clock,
                title: t('features.sla.title'),
                desc: t('features.sla.description'),
                chip: 'bg-amber-500/10 text-amber-600',
              },
            ].map((feature, index) => (
              <Card
                key={index}
                className="border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all shadow-xs rounded-2xl"
              >
                <CardContent className="p-7 space-y-3.5">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${feature.chip}`}>
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto rounded-3xl bg-primary text-primary-foreground px-6 py-12 sm:px-12 sm:py-16 text-center space-y-6 shadow-xl shadow-primary/15">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight">
            {t('cta')}
          </h2>
          <p className="text-base sm:text-lg text-primary-foreground/85 max-w-xl mx-auto">
            {t('ctaSubtitle')}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link href={`/${locale}/reports/new`}>
              <Button
                size="lg"
                variant="secondary"
                className="px-8 h-12 text-sm sm:text-base font-bold text-foreground bg-white hover:bg-white/90 shadow-md rounded-xl"
              >
                <Camera className="w-4 h-4 mr-2" />
                <span>{t('getStarted')}</span>
              </Button>
            </Link>
            <Link href={`/${locale}/map`}>
              <Button
                size="lg"
                variant="outline"
                className="px-7 h-12 text-sm sm:text-base font-semibold text-white border-white/30 bg-white/10 hover:bg-white/20 rounded-xl"
              >
                <Map className="w-4 h-4 mr-2" />
                <span>{t('exploreMap')}</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border/60 bg-card py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-extrabold">
                IR
              </div>
              <span className="text-sm font-bold text-foreground">InfraReport</span>
            </div>
            <p className="text-xs text-muted-foreground">
              © 2026 InfraReport. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
