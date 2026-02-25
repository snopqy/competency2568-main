// ~/composables/useMenu.js
import { ref, isRef, computed } from 'vue'

function normalizeRole(r) {
  const x = (r || '').toString().toLowerCase()
  if (x === 'evaluatee') return 'user'
  return ['admin', 'evaluator', 'user'].includes(x) ? x : 'user'
}

const MAP = {
  admin: [
    {
      label: 'MAIN',
      items: [
        { label: 'Dashboard', to: '/',              icon: 'mdi-view-dashboard-outline' },
        { label: 'Upload',    to: '/upload',        icon: 'mdi-tray-arrow-up' },
      ]
    },
    {
      label: 'MANAGEMENT',
      items: [
        { label: 'Users',         to: '/users',              icon: 'mdi-account-cog-outline' },
        { label: 'Topics',        to: '/admin/topics',       icon: 'mdi-format-list-bulleted' },
        { label: 'Indicators',    to: '/admin/indicators',   icon: 'mdi-target' },
        { label: 'Periods',       to: '/admin/periods',      icon: 'mdi-calendar-range' },
        { label: 'Assignments',   to: '/admin/assignments',  icon: 'mdi-account-multiple-check' },
        { label: 'Results',       to: '/admin/results',      icon: 'mdi-file-check-outline' },
      ]
    },
    {
      label: 'REPORTS',
      items: [
        { label: 'Normalized /60', to: '/reports/normalized', icon: 'mdi-chart-areaspline' },
        { label: 'Progress',       to: '/reports/progress',  icon: 'mdi-progress-check' },
        { label: 'API Docs', href: 'http://localhost:7000/docs', target: '_blank', icon: 'mdi-book-open-outline' },
      ]
    }
  ],

  evaluator: [
    {
      label: 'MAIN',
      items: [
        { label: 'Dashboard', to: '/',       icon: 'mdi-view-dashboard-outline' },
        { label: 'Upload',    to: '/upload', icon: 'mdi-tray-arrow-up' },
      ]
    },
    {
      label: 'EVALUATION',
      items: [
        { label: 'My Assignments',  to: '/evaluator/assignments', icon: 'mdi-clipboard-check-outline' },
        { label: 'History',          to: '/evaluator/history',     icon: 'mdi-history' },
      ]
    },
    {
      label: 'REPORTS',
      items: [
        { label: 'Normalized /60', to: '/reports/normalized', icon: 'mdi-chart-areaspline' },
        { label: 'Progress',       to: '/reports/progress',   icon: 'mdi-progress-check' },
      ]
    }
  ],

  user: [
    {
      label: 'MAIN',
      items: [
        { label: 'Dashboard', to: '/',           icon: 'mdi-view-dashboard-outline' },
        { label: 'Upload',    to: '/upload',     icon: 'mdi-tray-arrow-up' },
      ]
    },
    {
      label: 'MY EVALUATION',
      items: [
        { label: 'My Evaluation',   to: '/me',             icon: 'mdi-account' },
        { label: 'Upload Evidence', to: '/me/evidence',    icon: 'mdi-file-upload-outline' },
        { label: 'My Report',       to: '/me/report',      icon: 'mdi-file-chart' },
      ]
    },
    {
      label: 'REPORTS',
      items: [
        { label: 'Normalized /60', to: '/reports/normalized', icon: 'mdi-chart-areaspline' },
        { label: 'Progress',       to: '/reports/progress',   icon: 'mdi-progress-check' },
      ]
    }
  ]
}

export function useMenu(roleInput = 'user') {
  const r = isRef(roleInput) ? roleInput : ref(roleInput)

  const menu = computed(() => {
    const key = normalizeRole(r.value)
    return MAP[key] || MAP.user
  })

  return { menu }
}
