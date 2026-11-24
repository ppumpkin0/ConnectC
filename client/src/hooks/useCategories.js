// Loads a category list from the API, e.g. useCategories('orgs') → ['Academic', 'Arts', ...]
// The server owns the lists (server/src/utils/constants.js), so forms and validation always match.
import { useEffect, useState } from 'react'
import { api } from '../api.js'

export function useCategories(resource) {
  const [categories, setCategories] = useState([])
  useEffect(() => {
    api.get(`/${resource}/categories`).then((d) => setCategories(d.categories)).catch(() => setCategories([]))
  }, [resource])
  return categories
}
