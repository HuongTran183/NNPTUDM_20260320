var express = require('express');
var router = express.Router();
let mongoose = require('mongoose')
let inventorySchema = require('../schemas/inventories')

function validatePayload(product, quantity) {
  if (!product) {
    return { ok: false, message: 'product is required' }
  }

  if (!mongoose.Types.ObjectId.isValid(product)) {
    return { ok: false, message: 'product is invalid' }
  }

  let qty = Number(quantity)
  if (!Number.isInteger(qty) || qty <= 0) {
    return { ok: false, message: 'quantity must be a positive integer' }
  }

  return { ok: true, quantity: qty }
}

async function populateInventory(doc) {
  if (!doc) return doc
  return await doc.populate({
    path: 'product'
  })
}

// GET /api/v1/inventories
router.get('/', async function (req, res, next) {
  let result = await inventorySchema.find({}).populate({
    path: 'product'
  })
  res.send(result);
});

// GET /api/v1/inventories/:id
router.get('/:id', async function (req, res, next) {
  try {
    let result = await inventorySchema.findById(req.params.id).populate({
      path: 'product'
    })
    if (result) {
      res.status(200).send(result)
    } else {
      res.status(404).send({
        message: 'ID NOT FOUND'
      })
    }
  } catch (error) {
    res.status(404).send({
      message: 'ID NOT FOUND'
    })
  }
});

async function addStockHandler(req, res, next) {
  try {
    let valid = validatePayload(req.body.product, req.body.quantity)
    if (!valid.ok) {
      return res.status(400).send({ message: valid.message })
    }

    let result = await inventorySchema.findOneAndUpdate(
      { product: req.body.product },
      { $inc: { stock: valid.quantity } },
      { new: true }
    )

    if (!result) {
      return res.status(404).send({ message: 'INVENTORY NOT FOUND' })
    }

    res.send(await populateInventory(result));
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
}

async function removeStockHandler(req, res, next) {
  try {
    let valid = validatePayload(req.body.product, req.body.quantity)
    if (!valid.ok) {
      return res.status(400).send({ message: valid.message })
    }

    let result = await inventorySchema.findOneAndUpdate(
      {
        product: req.body.product,
        stock: { $gte: valid.quantity }
      },
      { $inc: { stock: -valid.quantity } },
      { new: true }
    )

    if (!result) {
      return res.status(400).send({ message: 'NOT ENOUGH STOCK OR INVENTORY NOT FOUND' })
    }

    res.send(await populateInventory(result));
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
}

// POST /api/v1/inventories/add-stock
router.post('/add-stock', addStockHandler)
router.post('/add_stock', addStockHandler)

// POST /api/v1/inventories/remove-stock
router.post('/remove-stock', removeStockHandler)
router.post('/remove_stock', removeStockHandler)

// POST /api/v1/inventories/reservation
router.post('/reservation', async function (req, res, next) {
  try {
    let valid = validatePayload(req.body.product, req.body.quantity)
    if (!valid.ok) {
      return res.status(400).send({ message: valid.message })
    }

    let result = await inventorySchema.findOneAndUpdate(
      {
        product: req.body.product,
        stock: { $gte: valid.quantity }
      },
      {
        $inc: {
          stock: -valid.quantity,
          reserved: valid.quantity
        }
      },
      { new: true }
    )

    if (!result) {
      return res.status(400).send({ message: 'NOT ENOUGH STOCK OR INVENTORY NOT FOUND' })
    }

    res.send(await populateInventory(result));
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
})

// POST /api/v1/inventories/sold
router.post('/sold', async function (req, res, next) {
  try {
    let valid = validatePayload(req.body.product, req.body.quantity)
    if (!valid.ok) {
      return res.status(400).send({ message: valid.message })
    }

    let result = await inventorySchema.findOneAndUpdate(
      {
        product: req.body.product,
        reserved: { $gte: valid.quantity }
      },
      {
        $inc: {
          reserved: -valid.quantity,
          soldCount: valid.quantity
        }
      },
      { new: true }
    )

    if (!result) {
      return res.status(400).send({ message: 'NOT ENOUGH RESERVED OR INVENTORY NOT FOUND' })
    }

    res.send(await populateInventory(result));
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
})

module.exports = router;