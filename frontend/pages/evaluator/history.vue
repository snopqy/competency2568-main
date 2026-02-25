<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()
const items = ref([]); const total = ref(0); const loading = ref(false); const errorMsg = ref('')
const options = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'id', order: 'desc' }] })
const statusColor = (s) => ({ draft: 'warning', submitted: 'success' })[s] || 'grey'
const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'ครู', key: 'evaluatee_name' },
  { title: 'ตัวชี้วัด', key: 'indicator_name' },
  { title: 'คะแนน', key: 'score', width: '90px' },
  { title: 'สถานะ', key: 'status', width: '100px' },
  { title: 'วันที่', key: 'updated_at', width: '160px' },
]
async function load() {
  loading.value = true
  try {
    const s = options.value.sortBy?.[0]
    const { data } = await $api.get('/api/results', { params: { page: options.value.page, pageSize: options.value.itemsPerPage, sort: `${s?.key||'id'}:${s?.order||'desc'}` } })
    items.value = data.items; total.value = data.meta.total
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}
onMounted(load); watch(options, load, { deep: true })
</script>
<template>
  <div>
    <h1 class="text-xl font-bold mb-4">ประวัติการประเมิน (History)</h1>
    <v-card>
      <v-data-table-server v-model:items-per-page="options.itemsPerPage" v-model:page="options.page" :items-length="total" :items="items" :loading="loading" :headers="headers" :sort-by="options.sortBy" @update:sort-by="s => options.sortBy = s">
        <template #item.status="{ item }"><v-chip :color="statusColor(item.status)" size="small" label>{{ item.status }}</v-chip></template>
      </v-data-table-server>
    </v-card>
  </div>
</template>
