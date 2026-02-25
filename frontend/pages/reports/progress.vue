<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()

const periods = ref([]); const selectedPeriod = ref(null)
const progressData = ref([]); const loading = ref(false); const errorMsg = ref('')

onMounted(async () => {
  try {
    const { data } = await $api.get('/api/periods?pageSize=100')
    periods.value = data.items || []
    if (periods.value.length) { selectedPeriod.value = periods.value[0].id; loadProgress() }
  } catch {}
})

async function loadProgress() {
  if (!selectedPeriod.value) return
  loading.value = true; errorMsg.value = ''
  try {
    const { data } = await $api.get('/api/reports/progress', { params: { period_id: selectedPeriod.value } })
    progressData.value = data.data || []
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}
watch(selectedPeriod, loadProgress)

const percentColor = (p) => p >= 80 ? 'success' : p >= 50 ? 'warning' : 'error'
</script>
<template>
  <div>
    <h1 class="text-xl font-bold mb-4">ความคืบหน้าการประเมิน (Progress)</h1>
    <v-select v-model="selectedPeriod" :items="periods" item-title="name_th" item-value="id" label="เลือกรอบ" density="comfortable" class="mb-4" style="max-width:400px" />
    <v-progress-linear v-if="loading" indeterminate class="mb-4" />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3">{{ errorMsg }}</v-alert>
    <v-card v-if="progressData.length">
      <v-table>
        <thead><tr><th>แผนก</th><th>ส่งแล้ว</th><th>ทั้งหมด</th><th>เปอร์เซ็นต์</th><th>ความคืบหน้า</th></tr></thead>
        <tbody>
          <tr v-for="d in progressData" :key="d.department">
            <td>{{ d.department }}</td>
            <td>{{ d.submitted }}</td>
            <td>{{ d.total }}</td>
            <td><v-chip :color="percentColor(d.percent)" size="small" label>{{ d.percent }}%</v-chip></td>
            <td style="min-width:200px"><v-progress-linear :model-value="d.percent" :color="percentColor(d.percent)" height="20" rounded><template #default>{{ d.percent }}%</template></v-progress-linear></td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
    <v-alert v-else-if="!loading" type="info" variant="tonal">ไม่มีข้อมูล</v-alert>
  </div>
</template>
