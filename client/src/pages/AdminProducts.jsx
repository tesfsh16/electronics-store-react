import { useEffect, useState, useRef } from "react";
import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadImage,
  aiDescribe,
} from "../api";

const emptyForm = {
  name: "",
  category: "Laptop",
  price: "",
  stock: "",
  image: "",
  imagePreview: undefined,
  description: "",
};

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const fileInputRef = useRef(null);

  // Load products from our backend on page open
  useEffect(() => {
    fetchProducts()
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load products.");
        setLoading(false);
      });
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
  };

  const handleEdit = (product) => {
    setForm({
      name: product.name || "",
      category: product.category || "Laptop",
      price: product.price ?? "",
      stock: product.stock ?? "",
      image: product.image || "",
      imagePreview: undefined,
      description: product.description || "",
    });
    setEditingId(product._id);
    // Clear any pending file selection
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;

    try {
      await deleteProduct(id);
      // Remove from local state so the UI updates instantly
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch {
      setError("Could not delete product.");
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Show preview using FileReader
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, imagePreview: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateDescription = async () => {
    // Use the product name and category as the specs input
    const specs = `${form.name} ${form.category} ${form.description}`.trim();
    if (!specs) {
      setError("Enter a product name first so the AI has something to work with.");
      return;
    }

    setGeneratingDesc(true);
    setError("");

    try {
      const data = await aiDescribe(specs);
      setForm((prev) => ({ ...prev, description: data.description }));
    } catch (err) {
      setError(err.message || "Could not generate description.");
    } finally {
      setGeneratingDesc(false);
    }
  };

  const handleUploadImage = async () => {    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("Please select an image file first.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const result = await uploadImage(file);
      // Set the uploaded image URL in the form
      setForm((prev) => ({
        ...prev,
        image: result.url,
        imagePreview: undefined,
      }));
      // Clear the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(err.message || "Failed to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      image: form.image.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
    };

    if (!payload.name || !payload.image || !payload.description) {
      setError("Name, image, and description are required.");
      setSubmitting(false);
      return;
    }

    if (Number.isNaN(payload.price) || payload.price < 0) {
      setError("Price must be a valid positive number.");
      setSubmitting(false);
      return;
    }

    if (Number.isNaN(payload.stock) || payload.stock < 0) {
      setError("Stock must be a valid positive number.");
      setSubmitting(false);
      return;
    }

    try {
      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        setProducts((prev) =>
          prev.map((p) => (p._id === editingId ? updated : p))
        );
      } else {
        const created = await createProduct(payload);
        setProducts((prev) => [created, ...prev]);
      }
      resetForm();
    } catch (err) {
      setError(err.message || "Failed to save product.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Admin — Product Catalog</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow p-4 grid gap-3 md:grid-cols-2"
      >
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Product name"
          className="border rounded p-2"
        />
        <select
          name="category"
          value={form.category}
          onChange={handleChange}
          className="border rounded p-2"
        >
          <option value="Laptop">Laptop</option>
          <option value="Phone">Phone</option>
          <option value="Accessories">Accessories</option>
        </select>
        <input
          name="price"
          type="number"
          min="0"
          value={form.price}
          onChange={handleChange}
          placeholder="Price in ETB"
          className="border rounded p-2"
        />
        <input
          name="stock"
          type="number"
          min="0"
          value={form.stock}
          onChange={handleChange}
          placeholder="Stock quantity"
          className="border rounded p-2"
        />
        {/* Image — upload a file OR paste a URL */}
        <div className="md:col-span-2 border rounded p-3 bg-gray-50">
          <p className="text-sm font-medium text-gray-700 mb-2">
            Product Image
          </p>

          {/* Option 1: upload a file from your computer */}
          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center mb-3">
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-blue-600 file:text-white hover:file:bg-blue-700"
            />
            <button
              type="button"
              onClick={handleUploadImage}
              disabled={uploading}
              className="px-3 py-1 rounded bg-green-600 text-white text-sm hover:bg-green-700 disabled:opacity-70 whitespace-nowrap"
            >
              {uploading ? "Uploading..." : "⬆ Upload Image"}
            </button>
          </div>

          {/* Preview: show local preview (before upload) or the saved URL */}
          {(form.imagePreview || form.image) && (
            <div className="flex items-center gap-3 mb-2">
              <img
                src={form.imagePreview || form.image}
                alt="Preview"
                className="w-16 h-16 object-cover rounded border"
              />
              {form.image && !form.imagePreview && (
                <span className="text-xs text-green-600 font-medium">
                  ✓ Uploaded successfully
                </span>
              )}
              {form.imagePreview && (
                <span className="text-xs text-yellow-600">
                  Preview — click "Upload Image" to save
                </span>
              )}
            </div>
          )}

          {/* Option 2: paste a URL directly */}
          <div>
            <p className="text-xs text-gray-500 mb-1">
              Or paste an image URL directly:
            </p>
            <input
              name="image"
              value={form.image}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg"
              className="border rounded p-2 w-full text-sm"
            />
          </div>
        </div>
        <div className="md:col-span-2">
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Description"
            rows={3}
            className="border rounded p-2 w-full"
          />
          <button
            type="button"
            onClick={handleGenerateDescription}
            disabled={generatingDesc}
            className="mt-1 text-sm px-3 py-1 rounded bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-70"
          >
            {generatingDesc ? "Generating..." : "✨ Generate with AI"}
          </button>
        </div>

        {error && (
          <p className="text-red-500 text-sm md:col-span-2">{error}</p>
        )}

        <div className="flex gap-3 md:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-70"
          >
            {submitting
              ? "Saving..."
              : editingId
              ? "Update Product"
              : "Add Product"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">
          Products ({products.length})
        </h2>
        {loading ? (
          <p>Loading products...</p>
        ) : products.length === 0 ? (
          <p>No products yet. Add your first product above.</p>
        ) : (
          <div className="grid gap-4">
            {products.map((product) => (
              <div
                key={product._id}
                className="bg-white rounded-lg shadow p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-14 h-14 object-cover rounded"
                  />
                  <div>
                    <p className="font-semibold">{product.name}</p>
                    <p className="text-sm text-gray-600">
                      {product.category} · ETB {product.price.toLocaleString()} ·
                      Stock: {product.stock}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(product)}
                    className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(product._id)}
                    className="px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminProducts;
