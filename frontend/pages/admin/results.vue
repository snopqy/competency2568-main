<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()

const items = ref([]); const total = ref(0); const loading = ref(false); const errorMsg = ref('')
const search = ref(''); const statusFilter = ref('')
const options = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'id', order: 'desc' }] })

const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'ครู', key: 'evaluatee_name' },
  { title: 'กรรมการ', key: 'evaluator_name' },
  { title: 'หัวข้อ', key: 'topic_title' },
  { title: 'ตัวชี้วัด', key: 'indicator_name' },
  { title: 'ประเภท', key: 'indicator_type', width: '110px' },
  { title: 'คะแนน', key: 'score', width: '90px' },
  { title: 'Yes/No', key: 'value_yes_no', width: '80px' },
  { title: 'สถานะ', key: 'status', width: '100px' },
]
const statusColor = (s) => ({ draft: 'warning', submitted: 'success', locked: 'error' })[s] || 'grey'

async function load() {
  loading.value = true
  const s = options.value.sortBy?.[0]
  try {
    const params = { page: options.value.page, pageSize: options.value.itemsPerPage, sort: `${s?.key||'id'}:${s?.order||'desc'}`, q: search.value }
    if (statusFilter.value) params.status = statusFilter.value
    const { data } = await $api.get('/api/results', { params })
    items.value = data.items; total.value = data.meta.total
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}
onMounted(load); watch(options, load, { deep: true }); watch(search, () => { options.value.page = 1; load() }); watch(statusFilter, () => { options.value.page = 1; load() })
</script>
<template>
  <div>
    <h1 class="text-xl font-bold mb-4">ผลการประเมิน (Results)</h1>
    <div class="flex gap-4 mb-4">
      <v-text-field v-model="search" label="ค้นหา..." density="comfortable" hide-details prepend-inner-icon="mdi-magnify" clearable class="flex-1" />
      <v-select v-model="statusFilter" :items="[{title:'ทั้งหมด',value:''},{title:'Draft',value:'draft'},{title:'Submitted',value:'submitted'}]" item-title="title" item-value="value" label="สถานะ" density="comfortable" hide-details style="max-width:180px" />
    </div>
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3">{{ errorMsg }}</v-alert>
    <v-card>
      <v-data-table-server v-model:items-per-page="options.itemsPerPage" v-model:page="options.page" :items-length="total" :items="items" :loading="loading" :headers="headers" :sort-by="options.sortBy" @update:sort-by="s => options.sortBy = s">
        <template #item.indicator_type="{ item }"><v-chip :color="item.indicator_type === 'score_1_4' ? 'blue' : 'orange'" size="small" label>{{ item.indicator_type }}</v-chip></template>
        <template #item.value_yes_no="{ item }">{{ item.value_yes_no != null ? (item.value_yes_no ? '✓' : '✗') : '-' }}</template>
        <template #item.status="{ item }"><v-chip :color="statusColor(item.status)" size="small" label>{{ item.status }}</v-chip></template>
      </v-data-table-server>
    </v-card>
  </div>
</template>
