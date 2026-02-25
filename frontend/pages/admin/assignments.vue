<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()

const search = ref(''); const items = ref([]); const total = ref(0); const loading = ref(false)
const dialog = ref(false); const editMode = ref(false); const errorMsg = ref('')
const form = ref({ evaluator_id: '', evaluatee_id: '', period_id: '', dept_id: '' })
const options = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'id', order: 'desc' }] })
const users = ref([]); const periods = ref([])

const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'กรรมการ', key: 'evaluator_name' },
  { title: 'ครู', key: 'evaluatee_name' },
  { title: 'รอบ', key: 'period_name' },
  { title: 'แผนก', key: 'dept_name' },
  { title: 'จัดการ', key: 'actions', sortable: false, width: '150px' },
]

async function load() {
  loading.value = true
  const s = options.value.sortBy?.[0]; const sortKey = s?.key || 'id'; const sortDir = s?.order || 'desc'
  try {
    const { data } = await $api.get('/api/assignments', { params: { page: options.value.page, pageSize: options.value.itemsPerPage, sort: `${sortKey}:${sortDir}`, q: search.value } })
    items.value = data.items; total.value = data.meta.total
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}

async function loadRefData() {
  try {
    const [u, p] = await Promise.all([
      $api.get('/api/users/server?itemsPerPage=100'),
      $api.get('/api/periods?pageSize=100')
    ])
    users.value = u.data?.items || []; periods.value = p.data?.items || []
  } catch {}
}

onMounted(() => { load(); loadRefData() }); watch(options, load, { deep: true }); watch(search, () => { options.value.page = 1; load() })

function openCreate() { editMode.value = false; form.value = { evaluator_id: '', evaluatee_id: '', period_id: '', dept_id: '' }; errorMsg.value=''; dialog.value=true }
function openEdit(item) { editMode.value = true; form.value = { ...item }; errorMsg.value=''; dialog.value=true }

async function save() {
  errorMsg.value = ''
  try {
    if (editMode.value) await $api.put(`/api/assignments/${form.value.id}`, form.value)
    else await $api.post('/api/assignments', form.value)
    dialog.value = false; load()
  } catch (e) {
    const err = e.response?.data
    if (err?.error === 'DUPLICATE_ASSIGNMENT') errorMsg.value = 'มอบหมายซ้ำ! กรรมการ-ครู-รอบนี้มีอยู่แล้ว'
    else errorMsg.value = err?.message || e.message
  }
}

async function remove(id) { if (!confirm('ยืนยันการลบ?')) return; try { await $api.delete(`/api/assignments/${id}`); load() } catch (e) { errorMsg.value = e.response?.data?.message || e.message } }
</script>
<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-bold">จัดการการมอบหมาย (Assignments)</h1>
      <v-btn color="primary" @click="openCreate" prepend-icon="mdi-plus">มอบหมายใหม่</v-btn>
    </div>
    <v-text-field v-model="search" label="ค้นหา..." density="comfortable" hide-details class="mb-4" prepend-inner-icon="mdi-magnify" clearable />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3" closable @click:close="errorMsg=''">{{ errorMsg }}</v-alert>
    <v-card>
      <v-data-table-server v-model:items-per-page="options.itemsPerPage" v-model:page="options.page" :items-length="total" :items="items" :loading="loading" :headers="headers" :sort-by="options.sortBy" @update:sort-by="s => options.sortBy = s">
        <template #item.actions="{ item }">
          <v-btn size="small" variant="text" color="primary" @click="openEdit(item)">แก้ไข</v-btn>
          <v-btn size="small" variant="text" color="error" @click="remove(item.id)">ลบ</v-btn>
        </template>
      </v-data-table-server>
    </v-card>
    <v-dialog v-model="dialog" max-width="550">
      <v-card>
        <v-card-title>{{ editMode ? 'แก้ไขการมอบหมาย' : 'มอบหมายใหม่' }}</v-card-title>
        <v-card-text>
          <v-select v-model="form.period_id" :items="periods" item-title="name_th" item-value="id" label="รอบประเมิน" class="mb-2" />
          <v-select v-model="form.evaluator_id" :items="users.filter(u => u.role === 'evaluator' || u.role === 'admin')" item-title="name_th" item-value="id" label="กรรมการ (Evaluator)" class="mb-2" />
          <v-select v-model="form.evaluatee_id" :items="users.filter(u => u.role === 'evaluatee')" item-title="name_th" item-value="id" label="ครู (Evaluatee)" class="mb-2" />
          <v-alert v-if="errorMsg" type="error" variant="tonal" density="compact">{{ errorMsg }}</v-alert>
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn variant="text" @click="dialog=false">ยกเลิก</v-btn><v-btn color="primary" @click="save">{{ editMode ? 'อัปเดต' : 'มอบหมาย' }}</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
