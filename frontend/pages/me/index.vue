<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, onMounted } from 'vue'
const { $api } = useNuxtApp()
const results = ref([]); const loading = ref(true); const errorMsg = ref('')
const statusColor = (s) => ({ draft: 'warning', submitted: 'success', locked: 'error' })[s] || 'grey'

onMounted(async () => {
  try {
    const { data } = await $api.get('/api/results?pageSize=100')
    results.value = data.items || []
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
})
</script>
<template>
  <div>
    <h1 class="text-xl font-bold mb-4">การประเมินของฉัน (My Evaluation)</h1>
    <v-progress-linear v-if="loading" indeterminate class="mb-4" />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3">{{ errorMsg }}</v-alert>
    <v-card v-if="!loading">
      <v-table density="comfortable">
        <thead><tr><th>หัวข้อ</th><th>ตัวชี้วัด</th><th>ประเภท</th><th>คะแนน</th><th>สถานะ</th></tr></thead>
        <tbody>
          <tr v-for="r in results" :key="r.id">
            <td>{{ r.topic_title }}</td>
            <td>{{ r.indicator_name }}</td>
            <td><v-chip :color="r.indicator_type === 'score_1_4' ? 'blue' : 'orange'" size="small" label>{{ r.indicator_type }}</v-chip></td>
            <td>{{ r.score ?? (r.value_yes_no != null ? (r.value_yes_no ? 'ใช่' : 'ไม่ใช่') : '-') }}</td>
            <td><v-chip :color="statusColor(r.status)" size="small" label>{{ r.status }}</v-chip></td>
          </tr>
          <tr v-if="!results.length"><td colspan="5" class="text-center text-grey py-6">ยังไม่มีผลการประเมิน</td></tr>
        </tbody>
      </v-table>
    </v-card>
    <div class="mt-4 flex gap-3">
      <NuxtLink to="/me/evidence"><v-btn variant="tonal" color="primary" prepend-icon="mdi-upload">อัปโหลดหลักฐาน</v-btn></NuxtLink>
      <NuxtLink to="/me/report"><v-btn variant="tonal" prepend-icon="mdi-file-chart">ดูรายงาน</v-btn></NuxtLink>
    </div>
  </div>
</template>
