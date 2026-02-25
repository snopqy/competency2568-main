<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()

const periods = ref([]); const selectedPeriod = ref(null)
const report = ref([]); const loading = ref(false); const errorMsg = ref('')

onMounted(async () => {
  try {
    const { data } = await $api.get('/api/periods?pageSize=100')
    periods.value = data.items || []
    if (periods.value.length) { selectedPeriod.value = periods.value[0].id; loadReport() }
  } catch {}
})

async function loadReport() {
  if (!selectedPeriod.value) return
  loading.value = true; errorMsg.value = ''
  try {
    const { data } = await $api.get('/api/reports/normalized', { params: { period_id: selectedPeriod.value } })
    report.value = data.data || []
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}
watch(selectedPeriod, loadReport)
</script>
<template>
  <div>
    <h1 class="text-xl font-bold mb-4">รายงาน Normalized /60</h1>
    <v-select v-model="selectedPeriod" :items="periods" item-title="name_th" item-value="id" label="เลือกรอบ" density="comfortable" class="mb-4" style="max-width:400px" />
    <v-progress-linear v-if="loading" indeterminate class="mb-4" />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3">{{ errorMsg }}</v-alert>
    <v-card v-if="report.length">
      <v-table>
        <thead>
          <tr>
            <th>ครู</th>
            <th v-for="(val, key) in report[0]?.topics" :key="key">{{ key }}</th>
            <th>รวม /60</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in report" :key="r.evaluatee_id">
            <td>{{ r.evaluatee_name }}</td>
            <td v-for="(val, key) in r.topics" :key="key">{{ val.weighted }}</td>
            <td class="font-bold">{{ r.total }}</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
    <v-alert v-else-if="!loading" type="info" variant="tonal">ไม่มีข้อมูลในรอบนี้</v-alert>
  </div>
</template>
