<script setup lang="ts">
import { useStore } from '@rstore/vue'
import { ref } from 'vue'

const store = useStore()

// Live query: updates pushed by the realtime plugin show up here too.
const { data: todos } = await store.todos.liveQuery(q => q.many())

const title = ref('')

async function addTodo() {
  await store.todos.create({
    id: crypto.randomUUID(),
    title: title.value,
    completed: 0,
  })
  title.value = ''
}
</script>

<template>
  <form @submit.prevent="addTodo()">
    <input v-model="title" placeholder="New todo" required>
    <button>Add</button>
  </form>

  <ul>
    <li v-for="todo in todos" :key="todo.id">
      {{ todo.title }}
    </li>
  </ul>
</template>
