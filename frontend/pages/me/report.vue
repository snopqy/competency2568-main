<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, onMounted } from 'vue'
const { $api } = useNuxtApp()
const loading = ref(true); const report = ref([]); const errorMsg = ref('')

onMounted(async () => {
  try {
    const { data } = await $api.get('/api/reports/normalized', { params: { period_id: 1 } })
    report.value = data.data || []
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
})

function printReport() { window.print() }
</script>
<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-bold">รายงานส่วนบุคคล</h1>
      <v-btn variant="tonal" prepend-icon="mdi-printer" @click="printReport">พิมพ์/PDF</v-btn>
    </div>
    <v-progress-linear v-if="loading" indeterminate class="mb-4" />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3">{{ errorMsg }}</v-alert>
    <template v-if="!loading">
      <v-card v-for="r in report" :key="r.evaluatee_id" class="mb-4">
        <v-card-title>{{ r.evaluatee_name }}</v-card-title>
        <v-card-text>
          <v-table density="compact">
            <thead><tr><th>หัวข้อ</th><th>น้ำหนัก</th><th>คะแนน</th></tr></thead>
            <tbody>
              <tr v-for="(val, key) in r.topics" :key="key">
                <td>{{ val.title }}</td>
                <td>{{ val.weight }}</td>
                <td>{{ val.weighted }}</td>
              </tr>
              <tr class="font-bold"><td>รวม</td><td></td><td>{{ r.total }} / 60</td></tr>
            </tbody>
          </v-table>
        </v-card-text>
      </v-card>
      <v-alert v-if="!report.length" type="info" variant="tonal">ยังไม่มีข้อมูล</v-alert>
    </template>
  </div>
</template>
