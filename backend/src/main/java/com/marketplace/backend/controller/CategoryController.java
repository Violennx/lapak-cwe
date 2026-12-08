package com.marketplace.backend.controller;

import com.marketplace.backend.model.Category;
import com.marketplace.backend.repository.CategoryRepository;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/categories")
@CrossOrigin(origins = "*")
public class CategoryController {

    private final CategoryRepository repository;

    public CategoryController(CategoryRepository repository) {
        this.repository = repository;
    }

    // READ
    @GetMapping
    public List<Category> getAll() {
        return repository.findAll();
    }

    // READ BY ID
    @GetMapping("/{id}")
    public Category getById(@PathVariable Integer id) {
        return repository.findById(id).orElse(null);
    }

    // CREATE
    @PostMapping
    public Category create(@RequestBody Category category) {
        return repository.save(category);
    }

    // UPDATE
    @PutMapping("/{id}")
    public Category update(
            @PathVariable Integer id,
            @RequestBody Category data) {

        Category category = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Kategori tidak ditemukan"));

        category.setNamaKategori(data.getNamaKategori());
        category.setDeskripsi(data.getDeskripsi());

        return repository.save(category);
    }

    // DELETE
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Integer id) {
        repository.deleteById(id);
    }
}