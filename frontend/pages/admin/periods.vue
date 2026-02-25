<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()

const search = ref(''); const items = ref([]); const total = ref(0); const loading = ref(false)
const dialog = ref(false); const editMode = ref(false); const errorMsg = ref('')
const form = ref({ code: '', name_th: '', buddhist_year: 2568, start_date: '', end_date: '', is_active: 1 })
const options = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'id', order: 'desc' }] })
const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'รหัส', key: 'code' },
  { title: 'ชื่อรอบ', key: 'name_th' },
  { title: 'ปี พ.ศ.', key: 'buddhist_year', width: '100px' },
  { title: 'เริ่ม', key: 'start_date', width: '120px' },
  { title: 'สิ้นสุด', key: 'end_date', width: '120px' },
  { title: 'สถานะ', key: 'is_active', width: '90px' },
  { title: 'จัดการ', key: 'actions', sortable: false, width: '150px' },
]

async function load() {
  loading.value = true
  const s = options.value.sortBy?.[0]; const sortKey = s?.key || 'id'; const sortDir = s?.order || 'desc'
  try {
    const { data } = await $api.get('/api/periods', { params: { page: options.value.page, pageSize: options.value.itemsPerPage, sort: `${sortKey}:${sortDir}`, q: search.value } })
    items.value = data.items; total.value = data.meta.total
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}
onMounted(load); watch(options, load, { deep: true }); watch(search, () => { options.value.page = 1; load() })

function openCreate() { editMode.value = false; form.value = { code: '', name_th: '', buddhist_year: 2568, start_date: '', end_date: '', is_active: 1 }; errorMsg.value=''; dialog.value=true }
function openEdit(item) { editMode.value = true; form.value = { ...item, start_date: item.start_date?.substring(0,10), end_date: item.end_date?.substring(0,10) }; errorMsg.value=''; dialog.value=true }
async function save() {
  errorMsg.value = ''
  try {
    if (editMode.value) await $api.put(`/api/periods/${form.value.id}`, form.value)
    else await $api.post('/api/periods', form.value)
    dialog.value = false; load()
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
}
async function remove(id) { if (!confirm('ยืนยันการลบ?')) return; try { await $api.delete(`/api/periods/${id}`); load() } catch (e) { errorMsg.value = e.response?.data?.message || e.message } }
</script>
<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-bold">จัดการรอบประเมิน (Periods)</h1>
      <v-btn color="primary" @click="openCreate" prepend-icon="mdi-plus">เพิ่มรอบ</v-btn>
    </div>
    <v-text-field v-model="search" label="ค้นหา..." density="comfortable" hide-details class="mb-4" prepend-inner-icon="mdi-magnify" clearable />
    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3" closable @click:close="errorMsg=''">{{ errorMsg }}</v-alert>
    <v-card>
      <v-data-table-server v-model:items-per-page="options.itemsPerPage" v-model:page="options.page" :items-length="total" :items="items" :loading="loading" :headers="headers" :sort-by="options.sortBy" @update:sort-by="s => options.sortBy = s">
        <template #item.is_active="{ item }"><v-chip :color="item.is_active ? 'success' : 'grey'" size="small" label>{{ item.is_active ? 'เปิด' : 'ปิด' }}</v-chip></template>
        <template #item.actions="{ item }">
          <v-btn size="small" variant="text" color="primary" @click="openEdit(item)">แก้ไข</v-btn>
          <v-btn size="small" variant="text" color="error" @click="remove(item.id)">ลบ</v-btn>
        </template>
      </v-data-table-server>
    </v-card>
    <v-dialog v-model="dialog" max-width="500">
      <v-card>
        <v-card-title>{{ editMode ? 'แก้ไขรอบ' : 'เพิ่มรอบ' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.code" label="รหัส" class="mb-2" />
          <v-text-field v-model="form.name_th" label="ชื่อรอบ" class="mb-2" />
          <v-text-field v-model.number="form.buddhist_year" label="ปี พ.ศ." type="number" class="mb-2" />
          <v-text-field v-model="form.start_date" label="วันเริ่ม" type="date" class="mb-2" />
          <v-text-field v-model="form.end_date" label="วันสิ้นสุด" type="date" class="mb-2" />
          <v-switch v-model="form.is_active" label="เปิดใช้งาน" :true-value="1" :false-value="0" />
          <v-alert v-if="errorMsg" type="error" variant="tonal" density="compact">{{ errorMsg }}</v-alert>
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn variant="text" @click="dialog=false">ยกเลิก</v-btn><v-btn color="primary" @click="save">{{ editMode ? 'อัปเดต' : 'สร้าง' }}</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
