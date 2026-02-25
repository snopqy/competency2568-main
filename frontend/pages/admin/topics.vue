<script setup>
definePageMeta({ layout: 'dashboard', middleware: 'auth' })
import { ref, watch, onMounted } from 'vue'
const { $api } = useNuxtApp()

const search = ref('')
const items = ref([])
const total = ref(0)
const loading = ref(false)
const dialog = ref(false)
const editMode = ref(false)
const form = ref({ code: '', title_th: '', description: '', weight: 0, active: 1 })
const errorMsg = ref('')
const successMsg = ref('')

const options = ref({ page: 1, itemsPerPage: 10, sortBy: [{ key: 'id', order: 'desc' }] })

const headers = [
  { title: 'ID', key: 'id', width: '60px' },
  { title: 'รหัส', key: 'code' },
  { title: 'ชื่อหัวข้อ', key: 'title_th' },
  { title: 'น้ำหนัก', key: 'weight', width: '100px' },
  { title: 'สถานะ', key: 'active', width: '100px' },
  { title: 'จัดการ', key: 'actions', sortable: false, width: '150px' },
]

async function load() {
  loading.value = true
  try {
    const sortKey = options.value.sortBy?.[0]?.key || 'id'
    const sortDir = options.value.sortBy?.[0]?.order || 'desc'
    const { data } = await $api.get('/api/topics', {
      params: { page: options.value.page, pageSize: options.value.itemsPerPage, sort: `${sortKey}:${sortDir}`, q: search.value }
    })
    items.value = data.items
    total.value = data.meta.total
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
  loading.value = false
}

onMounted(load)
watch(options, load, { deep: true })
watch(search, () => { options.value.page = 1; load() })

function openCreate() {
  editMode.value = false
  form.value = { code: '', title_th: '', description: '', weight: 0, active: 1 }
  errorMsg.value = ''; successMsg.value = ''
  dialog.value = true
}
function openEdit(item) {
  editMode.value = true
  form.value = { ...item }
  errorMsg.value = ''; successMsg.value = ''
  dialog.value = true
}

async function save() {
  errorMsg.value = ''; successMsg.value = ''
  try {
    if (editMode.value) {
      await $api.put(`/api/topics/${form.value.id}`, form.value)
      successMsg.value = 'อัปเดตสำเร็จ'
    } else {
      await $api.post('/api/topics', form.value)
      successMsg.value = 'สร้างสำเร็จ'
    }
    dialog.value = false; load()
  } catch (e) { errorMsg.value = e.response?.data?.message || e.message }
}

async function remove(id) {
  if (!confirm('ยืนยันการลบ?')) return
  try { await $api.delete(`/api/topics/${id}`); load() }
  catch (e) { errorMsg.value = e.response?.data?.message || e.message }
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-bold">จัดการหัวข้อประเมิน (Topics)</h1>
      <v-btn color="primary" @click="openCreate" prepend-icon="mdi-plus">เพิ่มหัวข้อ</v-btn>
    </div>

    <v-text-field v-model="search" label="ค้นหา..." density="comfortable" hide-details class="mb-4" prepend-inner-icon="mdi-magnify" clearable />

    <v-alert v-if="errorMsg" type="error" variant="tonal" class="mb-3" closable @click:close="errorMsg=''">{{ errorMsg }}</v-alert>

    <v-card>
      <v-data-table-server v-model:items-per-page="options.itemsPerPage" v-model:page="options.page"
        :items-length="total" :items="items" :loading="loading" :headers="headers"
        :sort-by="options.sortBy" @update:sort-by="s => options.sortBy = s">
        <template #item.active="{ item }">
          <v-chip :color="item.active ? 'success' : 'grey'" size="small" label>{{ item.active ? 'เปิด' : 'ปิด' }}</v-chip>
        </template>
        <template #item.actions="{ item }">
          <v-btn size="small" variant="text" color="primary" @click="openEdit(item)">แก้ไข</v-btn>
          <v-btn size="small" variant="text" color="error" @click="remove(item.id)">ลบ</v-btn>
        </template>
      </v-data-table-server>
    </v-card>

    <v-dialog v-model="dialog" max-width="500">
      <v-card>
        <v-card-title>{{ editMode ? 'แก้ไขหัวข้อ' : 'เพิ่มหัวข้อ' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.code" label="รหัส" :rules="[r => !!r || 'กรุณากรอก']" class="mb-2" />
          <v-text-field v-model="form.title_th" label="ชื่อหัวข้อ" :rules="[r => !!r || 'กรุณากรอก']" class="mb-2" />
          <v-textarea v-model="form.description" label="คำอธิบาย" rows="3" class="mb-2" />
          <v-text-field v-model.number="form.weight" label="น้ำหนัก" type="number" class="mb-2" />
          <v-switch v-model="form.active" label="เปิดใช้งาน" :true-value="1" :false-value="0" />
          <v-alert v-if="errorMsg" type="error" variant="tonal" density="compact">{{ errorMsg }}</v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog=false">ยกเลิก</v-btn>
          <v-btn color="primary" @click="save">{{ editMode ? 'อัปเดต' : 'สร้าง' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
