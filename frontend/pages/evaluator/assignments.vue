<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()
const items = ref([]); const total = ref(0); const loading = ref(false); const errorMsg = ref('')
const options = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'id', order: 'desc' }] })
const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'ครูผู้ถูกประเมิน', key: 'evaluatee_name' },
  { title: 'รอบ', key: 'period_name' },
  { title: 'แผนก', key: 'dept_name' },
  { title: 'การดำเนินการ', key: 'actions', sortable: false },
]
async function load() {
  loading.value = true
  try {
    const s = options.value.sortBy?.[0]
    const { data } = await $api.get('/api/assignments', { params: { page: options.value.page, pageSize: options.value.itemsPerPage, sort: `${s?.key||'id'}:${s?.order||'desc'}` } })
    items.value = data.items; total.value = data.meta.total
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}
onMounted(load); watch(options, load, { deep: true })
</script>
<template>
  <div>
    <h1 class="text-xl font-bold mb-4">งานมอบหมายของฉัน (My Assignments)</h1>
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3">{{ errorMsg }}</v-alert>
    <v-card>
      <v-data-table-server v-model:items-per-page="options.itemsPerPage" v-model:page="options.page" :items-length="total" :items="items" :loading="loading" :headers="headers" :sort-by="options.sortBy" @update:sort-by="s => options.sortBy = s">
        <template #item.actions="{ item }">
          <NuxtLink :to="`/evaluator/assignments/${item.id}`"><v-btn size="small" color="primary" variant="tonal" prepend-icon="mdi-lead-pencil">ให้คะแนน</v-btn></NuxtLink>
        </template>
      </v-data-table-server>
    </v-card>
  </div>
</template>
