<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'

const { $api } = useNuxtApp()
const auth = useAuthStore()
const role = computed(() => auth.user?.role || '')
const loading = ref(true)

// Dashboard stats for admin
const stats = ref({ users: 0, topics: 0, indicators: 0, periods: 0, assignments: 0 })
// Evaluator data
const myAssignments = ref([])
// Evaluatee data
const myResults = ref([])

onMounted(async () => {
  try {
    if (role.value === 'admin') {
      const [u, t, i, p, a] = await Promise.all([
        $api.get('/api/users/server?page=1&itemsPerPage=1'),
        $api.get('/api/topics?page=1&pageSize=1'),
        $api.get('/api/indicators-crud?page=1&pageSize=1'),
        $api.get('/api/periods?page=1&pageSize=1'),
        $api.get('/api/assignments?page=1&pageSize=1'),
      ])
      stats.value = {
        users: u.data?.total || u.data?.meta?.total || 0,
        topics: t.data?.meta?.total || 0,
        indicators: i.data?.meta?.total || 0,
        periods: p.data?.meta?.total || 0,
        assignments: a.data?.meta?.total || 0,
      }
    } else if (role.value === 'evaluator') {
      const res = await $api.get('/api/assignments?page=1&pageSize=50')
      myAssignments.value = res.data?.items || []
    } else {
      const res = await $api.get('/api/results?page=1&pageSize=50')
      myResults.value = res.data?.items || []
    }
  } catch (e) { console.error(e) }
  loading.value = false
})

const adminCards = [
  { title: 'ผู้ใช้', icon: 'mdi-account-group', key: 'users', color: 'blue', to: '/users' },
  { title: 'หัวข้อประเมิน', icon: 'mdi-format-list-bulleted', key: 'topics', color: 'purple', to: '/admin/topics' },
  { title: 'ตัวชี้วัด', icon: 'mdi-target', key: 'indicators', color: 'teal', to: '/admin/indicators' },
  { title: 'รอบประเมิน', icon: 'mdi-calendar-range', key: 'periods', color: 'orange', to: '/admin/periods' },
  { title: 'การมอบหมาย', icon: 'mdi-account-multiple-check', key: 'assignments', color: 'green', to: '/admin/assignments' },
]

const statusColor = (s) => ({ draft: 'warning', submitted: 'success', locked: 'error' })[s] || 'grey'
</script>

<template>
  <div class="container mx-auto px-4 py-6">
    <!-- Role badge -->
    <v-chip class="mb-4" :color="role === 'admin' ? 'red' : role === 'evaluator' ? 'blue' : 'green'" label>
      <v-icon start>mdi-shield-account</v-icon>
      {{ role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : role === 'evaluator' ? 'กรรมการประเมิน (Evaluator)' : 'ครูผู้ถูกประเมิน (Evaluatee)' }}
    </v-chip>

    <h1 class="text-2xl font-bold mb-6">แดชบอร์ด — ระบบประเมินบุคลากร</h1>

    <v-progress-linear v-if="loading" indeterminate class="mb-6" />

    <!-- ════════ ADMIN DASHBOARD ════════ -->
    <template v-if="role === 'admin' && !loading">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <NuxtLink v-for="c in adminCards" :key="c.key" :to="c.to" class="no-underline">
          <v-card :color="c.color" variant="tonal" class="hover:shadow-lg transition-shadow">
            <v-card-text class="text-center py-6">
              <v-icon size="40">{{ c.icon }}</v-icon>
              <div class="text-3xl font-bold mt-2">{{ stats[c.key] }}</div>
              <div class="text-caption mt-1">{{ c.title }}</div>
            </v-card-text>
          </v-card>
        </NuxtLink>
      </div>

      <v-card class="mb-4">
        <v-card-title>ลิงก์ด่วน</v-card-title>
        <v-card-text>
          <div class="flex flex-wrap gap-3">
            <NuxtLink to="/admin/results"><v-btn variant="tonal" color="primary">ผลการประเมิน</v-btn></NuxtLink>
            <NuxtLink to="/reports/normalized"><v-btn variant="tonal" color="primary">รายงาน Normalized /60</v-btn></NuxtLink>
            <NuxtLink to="/reports/progress"><v-btn variant="tonal" color="primary">ความคืบหน้า</v-btn></NuxtLink>
            <a href="/health" target="_blank"><v-btn variant="tonal">System Health</v-btn></a>
          </div>
        </v-card-text>
      </v-card>
    </template>

    <!-- ════════ EVALUATOR DASHBOARD ════════ -->
    <template v-if="role === 'evaluator' && !loading">
      <v-card>
        <v-card-title>งานมอบหมายที่ต้องประเมิน</v-card-title>
        <v-card-text>
          <v-alert v-if="!myAssignments.length" type="info" variant="tonal">ยังไม่มีงานมอบหมาย</v-alert>
          <v-table v-else>
            <thead><tr><th>ID</th><th>ครูผู้ถูกประเมิน</th><th>รอบ</th><th>แผนก</th><th>การดำเนินการ</th></tr></thead>
            <tbody>
              <tr v-for="a in myAssignments" :key="a.id">
                <td>{{ a.id }}</td>
                <td>{{ a.evaluatee_name }}</td>
                <td>{{ a.period_name }}</td>
                <td>{{ a.dept_name }}</td>
                <td>
                  <NuxtLink :to="`/evaluator/assignments/${a.id}`">
                    <v-btn size="small" color="primary" variant="tonal">ให้คะแนน</v-btn>
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </v-table>
        </v-card-text>
      </v-card>
    </template>

    <!-- ════════ EVALUATEE DASHBOARD ════════ -->
    <template v-if="role === 'evaluatee' && !loading">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <v-card>
          <v-card-title>ผลการประเมินของฉัน</v-card-title>
          <v-card-text>
            <v-alert v-if="!myResults.length" type="info" variant="tonal">ยังไม่มีผลการประเมิน</v-alert>
            <v-table v-else density="compact">
              <thead><tr><th>ตัวชี้วัด</th><th>คะแนน</th><th>สถานะ</th></tr></thead>
              <tbody>
                <tr v-for="r in myResults" :key="r.id">
                  <td>{{ r.indicator_name }}</td>
                  <td>{{ r.score ?? (r.value_yes_no != null ? (r.value_yes_no ? 'ใช่' : 'ไม่ใช่') : '-') }}</td>
                  <td><v-chip :color="statusColor(r.status)" size="small" label>{{ r.status }}</v-chip></td>
                </tr>
              </tbody>
            </v-table>
          </v-card-text>
        </v-card>

        <v-card>
          <v-card-title>ลิงก์ด่วน</v-card-title>
          <v-card-text>
            <div class="flex flex-col gap-3">
              <NuxtLink to="/me/evidence"><v-btn block variant="tonal" color="primary" prepend-icon="mdi-upload">อัปโหลดหลักฐาน</v-btn></NuxtLink>
              <NuxtLink to="/me/report"><v-btn block variant="tonal" color="primary" prepend-icon="mdi-file-chart">รายงานส่วนบุคคล</v-btn></NuxtLink>
              <NuxtLink to="/reports/normalized"><v-btn block variant="tonal" prepend-icon="mdi-chart-areaspline">Normalized /60</v-btn></NuxtLink>
            </div>
          </v-card-text>
        </v-card>
      </div>
    </template>
  </div>
</template>

<style scoped>
.no-underline { text-decoration: none; color: inherit; }
</style>
