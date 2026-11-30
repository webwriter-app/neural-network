<!-- webwriter:metadata:start -->
# Neural Network (`@webwriter/neural-network@2.1.2`)
[License: MIT](LICENSE) · Version 2.1.2 · `npm install @webwriter/neural-network`

Visualize feed-forward neural networks with custom datasets, training, and prediction.
<!-- webwriter:metadata:end -->

<!-- webwriter:manual:start -->
Learners see how layers, neurons, activation functions and hyperparameters change what a feed-forward network learns from a numeric data set, for regression or classification. Training runs in the browser with TensorFlow.js, and the panels show the loss, the weights and the predictions.

The two snippets are networks for the built-in data sets, Boston House Pricing (regression) and Pima Indians Diabetes (classification). Their `dataSet` has no rows: the widget loads the rows of a built-in data set itself.

To set up a network for your own data:

1. Write the data set with all its rows into `dataSet`. Write it into `availableDataSets` as well, since the Data set panel lists only those (without the key, the two built-in ones). Keep it to a few hundred rows: the block is saved again with every change.
2. Training uses the numbers as written, and values in the hundreds make it stall, a classification at chance. So rescale a feature or label whose values go well beyond 10, such as g to kg or km/h to 10 km/h, also where a request names the smaller unit; keep a column whose values already lie within about 0 to 20 in the unit given. Name the unit in the column's description.
3. Add one input layer whose `featureKeys` name columns of the data set, any dense layers, and one output layer with a copy of the data set's `labelDesc`.
4. Connect them in `layerConnectionConfs` from the input to the output, and place them with `pos`, the input at the bottom.
5. Lock what learners should not change in `settings`.
6. With a few dozen rows or fewer, write `"trainOptions": {"learningRate": "0.01", "batchSize": "4"}` (both keys: the object replaces the default whole): at the default learning rate 0.001 such a network barely learns in a few hundred epochs.

Limitations: dense layers only, and a single output layer. A trained model is not saved; the JSON export contains its weights, but importing it restores only the configuration.
<!-- webwriter:manual:end -->

<!-- webwriter:reference:start -->
## Usage
Each widget is a custom element with a script. From a CDN:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@webwriter/neural-network/dist/widgets/webwriter-neural-network.js"></script>
<webwriter-neural-network></webwriter-neural-network>
```

With a bundler, run `npm install @webwriter/neural-network` and import `@webwriter/neural-network/widgets/webwriter-neural-network.js`.

## `WebwriterNeuralNetwork` (`<webwriter-neural-network>`)

Feed-forward neural network that learners build, train in the browser on a numeric data set and
predict with, for regression or classification. Use it to show how layers, neurons, activation
functions and hyperparameters change what a network learns.

All its content is the data block: the layers and their connections, the active and the selectable
data sets, the training options, what learners may change, and the Help entries. Omitted keys take
their defaults: without a block it shows the Boston House Pricing data set and an empty network that
learners build from the Start panel. A trained model is not saved.

| Name (Attribute Name) | Type | Description | Default |
| :-- | :-- | :-- | :-- |
| `editable` | `boolean` | Author mode for everyone who sees the widget, readers included: shows the Settings tab and Q&A editing, and ignores `settings`. The snippets set it so that authors can configure the widget after inserting it; leave it out where `settings` should restrict learners. | - |

**Data block:** The network, its data sets, the training options, what learners may change and the Help entries.

<details>
<summary>JSON Schema</summary>

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://cdn.jsdelivr.net/npm/@webwriter/neural-network@2/schemas/configuration.schema.json",
  "title": "Neural network configuration",
  "description": "The data block of <webwriter-neural-network>: one JSON object. Every key is optional. A missing key takes its default; a present key replaces its default whole, as nested keys are not merged. The widget writes a key back whenever learners or authors change it. A trained model is not saved.",
  "type": "object",
  "properties": {
    "dataSet": {
      "$ref": "#/$defs/dataSet",
      "description": "The active data set, which the network trains on. Default: Boston House Pricing."
    },
    "availableDataSets": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/dataSet"
      },
      "description": "The data sets learners can choose from in the Data set panel, with unique names. Include the active dataSet: the choice is matched by name. Default: Boston House Pricing and Pima Indians Diabetes."
    },
    "layerConfs": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/layer"
      },
      "description": "The layers. A trainable network has at least one input layer, any number of dense layers and exactly one output layer. Default: [], an empty network that learners build from the Start panel."
    },
    "layerConnectionConfs": {
      "type": "array",
      "description": "Which layer feeds which, so that every layer lies on a path from an input layer to the output layer, without cycles. Nothing feeds an input layer and the output layer feeds nothing. A layer with several sources concatenates them in the order listed here. Default: [].",
      "items": {
        "type": "object",
        "required": [
          "sourceLayerId",
          "targetLayerId"
        ],
        "properties": {
          "sourceLayerId": {
            "type": "integer",
            "description": "layerId of the layer whose outputs are passed on."
          },
          "targetLayerId": {
            "type": "integer",
            "description": "layerId of the layer that receives them."
          }
        }
      }
    },
    "trainOptions": {
      "type": "object",
      "description": "Hyperparameters, each a number written as a string. Training always uses the Adam optimizer, mean squared error for regression, categorical cross-entropy for classification, and no dropout.",
      "required": [
        "learningRate",
        "batchSize"
      ],
      "properties": {
        "learningRate": {
          "type": "string",
          "default": "0.001",
          "description": "Learning rate of the Adam optimizer. The panel offers 0.0001, 0.001, 0.01, 0.1 and 1. Use 0.01 for a few dozen rows or fewer, which barely learn at 0.001."
        },
        "batchSize": {
          "type": "string",
          "default": "16",
          "description": "Rows per training step. The panel offers the powers of two from 1 to 512."
        },
        "dropoutRate": {
          "type": "string",
          "default": "0",
          "description": "Shown and editable from 0 to 1, but training does not apply it."
        },
        "lossFunction": {
          "type": "string",
          "default": "meanSquaredError",
          "description": "Kept, not used."
        },
        "optimizer": {
          "type": "string",
          "default": "sgd",
          "description": "Kept, not used."
        }
      }
    },
    "settings": {
      "type": "object",
      "description": "What learners may see and change. Ignored while the editable attribute is present. All true by default, but a missing key counts as false, so write all 17. mayEditLayers and mayEditHyperparameters only group the three settings after them in the Settings tab, which switches the three off with their group: keep a group true while one of its three is.",
      "properties": {
        "mayImport": {
          "type": "boolean",
          "description": "Start panel: replace the network with a JSON configuration file or a recommended network."
        },
        "showDefaultConfs": {
          "type": "boolean",
          "description": "With mayImport: offer the Boston House Pricing and Pima Indians Diabetes networks."
        },
        "mayExport": {
          "type": "boolean",
          "description": "Start panel: export the configuration as a JSON file."
        },
        "allowDenseLayers": {
          "type": "boolean",
          "description": "Offer dense layers when adding layers."
        },
        "mayAddAndRemoveLayers": {
          "type": "boolean",
          "description": "Add, duplicate and delete layers."
        },
        "mayEditLayers": {
          "type": "boolean",
          "description": "Group of the next three."
        },
        "maySelectDataOnInputLayer": {
          "type": "boolean",
          "description": "Choose the features of an input layer."
        },
        "mayChangeNeurons": {
          "type": "boolean",
          "description": "Change the number of neurons of a dense layer."
        },
        "mayChangeActivationFunction": {
          "type": "boolean",
          "description": "Change the activation of a layer."
        },
        "mayChangeLayerConnections": {
          "type": "boolean",
          "description": "Connect and disconnect layers."
        },
        "maySelectDataSet": {
          "type": "boolean",
          "description": "Choose another of the availableDataSets."
        },
        "mayManageDataSets": {
          "type": "boolean",
          "description": "With maySelectDataSet: create and delete data sets."
        },
        "showPlots": {
          "type": "boolean",
          "description": "Plot the features against the label."
        },
        "mayEditHyperparameters": {
          "type": "boolean",
          "description": "Group of the next three."
        },
        "mayEditBatchSize": {
          "type": "boolean",
          "description": "Change batchSize."
        },
        "mayEditLearningRate": {
          "type": "boolean",
          "description": "Change learningRate."
        },
        "mayEditDropoutRate": {
          "type": "boolean",
          "description": "Change dropoutRate."
        }
      }
    },
    "qAndA": {
      "type": "array",
      "description": "Questions and answers of the Help panel, with unique titles. Default: one entry that explains why options can be locked.",
      "items": {
        "type": "object",
        "required": [
          "title",
          "description"
        ],
        "properties": {
          "title": {
            "type": "string",
            "description": "The question."
          },
          "description": {
            "type": "string",
            "description": "The answer, as plain text."
          }
        }
      }
    }
  },
  "$defs": {
    "dataSet": {
      "type": "object",
      "description": "A table of numeric features with one label per row. The name and texts of a built-in data set are translated.",
      "required": [
        "name",
        "description",
        "type",
        "featureDescs",
        "labelDesc",
        "data"
      ],
      "properties": {
        "name": {
          "type": "string",
          "description": "Unique name, shown and used to match data sets. Boston House Pricing and Pima Indians Diabetes are built in."
        },
        "description": {
          "type": "string",
          "description": "What the data is about, shown in the Data set panel."
        },
        "type": {
          "enum": [
            "regression",
            "classification"
          ],
          "description": "regression: the label is any number and the output layer has one neuron. classification: the label is a class id, the output layer has one neuron per class, and accuracy is plotted."
        },
        "featureDescs": {
          "type": "array",
          "description": "The feature columns, in the order of the values in each row's features.",
          "items": {
            "type": "object",
            "required": [
              "key",
              "description"
            ],
            "properties": {
              "key": {
                "type": "string",
                "description": "Short unique column name, shown on the input neuron. Input layers list it in featureKeys."
              },
              "description": {
                "type": "string",
                "description": "What the column means, with its unit or coding, such as Weight (kg) or 0 = no, 1 = yes."
              }
            }
          }
        },
        "labelDesc": {
          "$ref": "#/$defs/labelDesc"
        },
        "data": {
          "type": "array",
          "description": "The rows. Training uses the numbers as written, without normalising them, and values in the hundreds make it stall: rescale a column whose values go well beyond 10, such as g to kg, and keep one that already fits. It validates on the last 10 %, so mix the rows. Only the built-in data sets may leave it empty: the widget then loads their rows.",
          "items": {
            "type": "object",
            "required": [
              "features",
              "label"
            ],
            "properties": {
              "features": {
                "type": "array",
                "items": {
                  "type": "number"
                },
                "description": "One number per featureDescs entry, in that order."
              },
              "label": {
                "type": "number",
                "description": "The value to predict: any number for regression, a class id for classification."
              }
            }
          }
        }
      },
      "if": {
        "required": [
          "type"
        ],
        "properties": {
          "type": {
            "const": "classification"
          }
        }
      },
      "then": {
        "properties": {
          "labelDesc": {
            "required": [
              "classes"
            ]
          }
        }
      },
      "examples": [
        {
          "name": "Exam",
          "description": "Study and sleep hours of students.",
          "type": "classification",
          "featureDescs": [
            {
              "key": "STUDY",
              "description": "Hours studied"
            },
            {
              "key": "SLEEP",
              "description": "Hours slept"
            }
          ],
          "labelDesc": {
            "key": "PASS",
            "description": "Passed the exam",
            "classes": [
              {
                "id": 0,
                "description": "No"
              },
              {
                "id": 1,
                "description": "Yes"
              }
            ]
          },
          "data": [
            {
              "features": [
                1,
                5
              ],
              "label": 0
            },
            {
              "features": [
                6,
                8
              ],
              "label": 1
            },
            {
              "features": [
                2,
                8
              ],
              "label": 0
            },
            {
              "features": [
                7,
                6
              ],
              "label": 1
            }
          ]
        }
      ]
    },
    "labelDesc": {
      "type": "object",
      "description": "The label column, which the network predicts.",
      "required": [
        "key",
        "description"
      ],
      "properties": {
        "key": {
          "type": "string",
          "description": "Short column name, shown on the output neuron of a regression."
        },
        "description": {
          "type": "string",
          "description": "What the label means, with its unit."
        },
        "classes": {
          "type": "array",
          "description": "Classification only: the classes, where the class at position i has id i.",
          "items": {
            "type": "object",
            "required": [
              "description"
            ],
            "properties": {
              "id": {
                "type": "integer",
                "minimum": 0,
                "description": "The class id that labels use: the position of the class, 0 to k-1. Shown on its output neuron."
              },
              "description": {
                "type": "string",
                "description": "Name of the class, shown with predictions."
              }
            }
          }
        }
      }
    },
    "layer": {
      "type": "object",
      "description": "A layer. HTML_TAG and LAYER_TYPE go together: input-layer with Input, dense-layer with Dense, output-layer with Output.",
      "required": [
        "HTML_TAG",
        "LAYER_TYPE",
        "LAYER_NAME",
        "layerId",
        "activation",
        "pos"
      ],
      "properties": {
        "HTML_TAG": {
          "enum": [
            "input-layer",
            "dense-layer",
            "output-layer"
          ],
          "description": "The kind of layer, which decides how it is built."
        },
        "LAYER_TYPE": {
          "enum": [
            "Input",
            "Dense",
            "Output"
          ],
          "description": "The kind of layer, which decides its neurons and name."
        },
        "LAYER_NAME": {
          "type": "string",
          "description": "The name shown for the layer. Input layer, Dense layer and Output layer are translated; another name is shown as written."
        },
        "layerId": {
          "type": "integer",
          "minimum": 1,
          "description": "Unique id that layerConnectionConfs refer to."
        },
        "activation": {
          "$ref": "#/$defs/activation"
        },
        "pos": {
          "type": "object",
          "description": "Centre of the layer in pixels; a larger y is lower. The view fits all layers, so only the distances matter: a layer is 145 px high and 140 px wider per neuron, so stack layers about 400 apart with the input at the bottom.",
          "required": [
            "x",
            "y"
          ],
          "properties": {
            "x": {
              "type": "number",
              "description": "Horizontal position."
            },
            "y": {
              "type": "number",
              "description": "Vertical position."
            }
          }
        },
        "firstSpawn": {
          "type": "boolean",
          "description": "true only for a layer just added, which announces itself once. Write false or leave it out."
        },
        "featureKeys": {
          "type": "array",
          "minItems": 1,
          "items": {
            "type": "string"
          },
          "description": "Input layers: keys of the data set's featureDescs, one neuron each. Selecting another data set selects all of its features."
        },
        "units": {
          "type": "integer",
          "minimum": 1,
          "description": "Dense layers: the number of neurons."
        },
        "labelDesc": {
          "$ref": "#/$defs/labelDesc",
          "description": "Output layers: a copy of the data set's labelDesc. One neuron for regression, one per class for classification."
        }
      },
      "oneOf": [
        {
          "properties": {
            "HTML_TAG": {
              "const": "input-layer"
            },
            "LAYER_TYPE": {
              "const": "Input"
            }
          },
          "required": [
            "featureKeys"
          ]
        },
        {
          "properties": {
            "HTML_TAG": {
              "const": "dense-layer"
            },
            "LAYER_TYPE": {
              "const": "Dense"
            }
          },
          "required": [
            "units"
          ]
        },
        {
          "properties": {
            "HTML_TAG": {
              "const": "output-layer"
            },
            "LAYER_TYPE": {
              "const": "Output"
            }
          },
          "required": [
            "labelDesc"
          ]
        }
      ]
    },
    "activation": {
      "type": "object",
      "description": "The activation of the layer's neurons: one of the built-in activations, copied whole from the examples so that the layer panel can select it and translate its description. Input layers ignore it (write None); dense layers default to ReLu; use Softmax on the output layer for classification and None for regression.",
      "required": [
        "name",
        "tfName",
        "description",
        "range"
      ],
      "properties": {
        "name": {
          "enum": [
            "None",
            "ReLu",
            "Sigmoid",
            "Tanh",
            "Softmax"
          ],
          "description": "Name of the activation, shown with its graphic."
        },
        "tfName": {
          "enum": [
            null,
            "relu",
            "sigmoid",
            "tanh",
            "softmax"
          ],
          "description": "The TensorFlow.js activation that training applies; null is linear."
        },
        "description": {
          "type": "string",
          "description": "What the activation does, shown in the layer panel."
        },
        "range": {
          "type": "string",
          "description": "The range of its output values, shown as written."
        },
        "fullName": {
          "type": "string",
          "description": "Long name, not shown."
        },
        "img": {
          "type": "string",
          "description": "A graphic that versions 2.0.0 to 2.1.2 saved. Ignored, and left out at the next change of the layers."
        }
      },
      "examples": [
        {
          "name": "None",
          "tfName": null,
          "description": "No additional function is applied.",
          "range": "(-∞,∞)"
        },
        {
          "name": "ReLu",
          "tfName": "relu",
          "description": "Negative values are rounded up to zero.",
          "range": "[0,∞)"
        },
        {
          "name": "Sigmoid",
          "tfName": "sigmoid",
          "description": "Largely negative values are mapped to values close to zero while largely positive values will be mapped to values close to one (see the graphic).",
          "range": "(0,1)"
        },
        {
          "name": "Tanh",
          "tfName": "tanh",
          "description": "Largely negative values are mapped to values close to minus one while largely positive values will be mapped to values close to one (see the graphic).",
          "range": "(-1,1)"
        },
        {
          "name": "Softmax",
          "tfName": "softmax",
          "description": "Create a probability distribution such that the output values of all neurons in this layer add up to one.",
          "range": "(0,1)"
        }
      ]
    }
  }
}
```

</details>

**Signals:**
- `history` (table): The training history: column `epoch`, then the metrics that training logs (`loss` and `val_loss`, for classification also `acc` and `val_acc`), one row per finished epoch. Empty before training and after a reload, since a trained model is not saved.
- `loss` (number): The training loss of the last finished epoch, or null before training.

**Properties:**
- `signals`: The published signals, as `static signals` describes them.
- `setupStatus`: Runtime state: whether the canvas is ready and the widget is still loading. Not saved.
- `settings`: The `settings` key of the data block: what learners may see and change. Assign a new object to change it.
- `qAndA`: The `qAndA` key of the data block: the entries of the Help panel.
- `canvas`: Runtime state: the canvas that draws the network, once it is created. Not saved.
- `network`: Runtime state: the internal network element that holds the layers and built tensors. Not saved.
- `layerConfs`: The `layerConfs` key of the data block: the layers.
- `layerConnectionConfs`: The `layerConnectionConfs` key of the data block: which layer feeds which.
- `dataSet`: The `dataSet` key of the data block: the active data set.
- `availableDataSets`: The `availableDataSets` key of the data block: the data sets learners can choose from.
- `trainOptions`: The `trainOptions` key of the data block: the hyperparameters.
- `modelConf`: Runtime state: the built TensorFlow.js model, its training progress and history. Not saved; a reload starts untrained.
- `selected`: Runtime state: the id of the selected layer, neuron or edge. Not saved.
- `selectedEle`: Runtime state: the selected layer, neuron or edge element. Not saved.
- `panel`: Runtime state: the name of the open side panel, such as `network` or `train`, or undefined. Not saved.

**Events:**
- `focus`: Plain `Event` dispatched on the widget when the network canvas is clicked.

**CSS parts:**
- `canvas`: The drawing area with the network.
- `menu`: The side menu with the panels.

**CSS properties:**
- `--ww-text-color`: Text color of the widget and the network labels.
- `--ww-font-family`: Font family of the widget.
- `--ww-theme-accent-1`: Color of the layers, neurons and edges of the network.
- `--ww-theme-accent-2`: Color of the selected layer, neuron or edge.
- `--sl-color-neutral-0`: Host background color (forwarded from Shoelace).
- `--sl-color-neutral-50`: Divider color (forwarded from Shoelace).

**Methods:**
- `importCsv(file)`: Reads a CSV file (features, then the label column) as a new data set; resolves to a function that adds and selects it.
- `importJson(file)`: Reads an exported `.json` configuration (`version: 1`; `weights` are ignored); resolves to a function that replaces the network and data sets.
- `exportCsv()`: Resolves to a CSV file of the active data set, with a header row and the label last.
- `exportJson()`: Resolves to a JSON file of the configuration (`version: 1`) and, once trained, the weights and biases under `weights`.

**Editing config:** `label: Neural Network` · `importFormats: .csv, .json` · `exportFormats: text/csv, application/json`

## Examples
Markup from the package's snippets: the most complete example of each widget variant, and one from each snippet. `…` marks a data URL shortened to its media type. Copy the structure and attribute encoding, then replace the content.

<details>
<summary>Pima-Indians-Diabetes: <code>&lt;webwriter-neural-network&gt;</code></summary>

```html
<webwriter-neural-network id="ww-04da6a75-cefc-47e3-b229-39934404cb4f" style="width: 800px; height: 600px" editable=""><script type="application/json" slot="data">{"settings":{"mayImport":true,"showDefaultConfs":true,"mayExport":true,"allowDenseLayers":true,"mayAddAndRemoveLayers":true,"mayEditLayers":true,"maySelectDataOnInputLayer":true,"mayChangeNeurons":true,"mayChangeActivationFunction":true,"mayChangeLayerConnections":true,"maySelectDataSet":true,"mayManageDataSets":true,"showPlots":true,"mayEditHyperparameters":true,"mayEditBatchSize":true,"mayEditLearningRate":true,"mayEditDropoutRate":true},"layerConfs":[{"HTML_TAG":"input-layer","LAYER_TYPE":"Input","LAYER_NAME":"Input layer","activation":{"name":"None","tfName":null,"description":"No additional function is applied.","range":"(-∞,∞)"},"pos":{"x":1632,"y":1527},"firstSpawn":false,"layerId":1,"featureKeys":["PREG","GLUC","BLOOD","SKIN","INS","BMI","PEDI","AGE"]},{"HTML_TAG":"dense-layer","LAYER_TYPE":"Dense","LAYER_NAME":"Dense layer","units":12,"activation":{"name":"ReLu","tfName":"relu","description":"Negative values are rounded up to zero.","range":"[0,∞)"},"pos":{"x":1634,"y":1108},"firstSpawn":false,"layerId":2},{"HTML_TAG":"output-layer","LAYER_TYPE":"Output","LAYER_NAME":"Output layer","activation":{"name":"Softmax","tfName":"softmax","description":"Create a probability distribution such that the output values of all neurons in this layer add up to one.","range":"(0,1)"},"pos":{"x":1629,"y":279},"firstSpawn":false,"layerId":3,"labelDesc":{"key":"DIA","description":"Diabetes","classes":[{"id":0,"description":"No"},{"id":1,"description":"Yes"}]}},{"HTML_TAG":"dense-layer","LAYER_TYPE":"Dense","LAYER_NAME":"Dense layer","units":8,"activation":{"name":"ReLu","tfName":"relu","description":"Negative values are rounded up to zero.","range":"[0,∞)"},"pos":{"x":1601,"y":688},"firstSpawn":false,"layerId":4}],"layerConnectionConfs":[{"sourceLayerId":4,"targetLayerId":3},{"sourceLayerId":2,"targetLayerId":4},{"sourceLayerId":1,"targetLayerId":2}],"dataSet":{"name":"Pima Indians Diabetes","description":"The Pima Indians Diabetes data set involves predicting the onset of diabetes within 5 years in Pima Indians given medical details. It is a binary (2-class) classification problem. The number of observations for each class is not balanced. There are 768 observations with 8 input variables and 1 output variable. Missing values are believed to be encoded with zero values.","type":"classification","featureDescs":[{"key":"PREG","description":"Number of times pregnant"},{"key":"GLUC","description":"Plasma glucose concentration a 2 hours in an oral glucose tolerance test."},{"key":"BLOOD","description":"Diastolic blood pressure (mm Hg)"},{"key":"SKIN","description":"Triceps skinfold thickness (mm)"},{"key":"INS","description":"2-Hour serum insulin (mu U/ml)"},{"key":"BMI","description":"Body mass index (weight in kg/(height in m)^2)"},{"key":"PEDI","description":"Diabetes pedigree function"},{"key":"AGE","description":"Age (years)"}],"labelDesc":{"key":"DIA","description":"Diabetes","classes":[{"id":0,"description":"No"},{"id":1,"description":"Yes"}]},"data":[]},"trainOptions":{"learningRate":"0.001","dropoutRate":"0","batchSize":"32","lossFunction":"meanSquaredError","optimizer":"sgd"}}</script></webwriter-neural-network>
```

</details>

<details>
<summary>Boston-House-Pricing: <code>&lt;webwriter-neural-network&gt;</code></summary>

```html
<webwriter-neural-network id="ww-17cc0ca4-da2a-4553-83c6-ec968f821f57" style="width: 800px; height: 600px" editable=""><script type="application/json" slot="data">{"settings":{"mayImport":true,"showDefaultConfs":true,"mayExport":true,"allowDenseLayers":true,"mayAddAndRemoveLayers":true,"mayEditLayers":true,"maySelectDataOnInputLayer":true,"mayChangeNeurons":true,"mayChangeActivationFunction":true,"mayChangeLayerConnections":true,"maySelectDataSet":true,"mayManageDataSets":true,"showPlots":true,"mayEditHyperparameters":true,"mayEditBatchSize":true,"mayEditLearningRate":true,"mayEditDropoutRate":true},"layerConfs":[{"HTML_TAG":"input-layer","LAYER_TYPE":"Input","LAYER_NAME":"Input layer","activation":{"name":"None","tfName":null,"description":"No additional function is applied.","range":"(-∞,∞)"},"pos":{"x":1632,"y":1527},"firstSpawn":false,"layerId":1,"featureKeys":["CRIM","ZN","INDUS","CHAS","NOX","RM","AGE","DIS","RAD","TAX","PTRATIO","B","LSTAT"]},{"HTML_TAG":"dense-layer","LAYER_TYPE":"Dense","LAYER_NAME":"Dense layer","units":12,"activation":{"name":"ReLu","tfName":"relu","description":"Negative values are rounded up to zero.","range":"[0,∞)"},"pos":{"x":1634,"y":1108},"firstSpawn":false,"layerId":2},{"HTML_TAG":"output-layer","LAYER_TYPE":"Output","LAYER_NAME":"Output layer","activation":{"name":"None","tfName":null,"description":"No additional function is applied.","range":"(-∞,∞)"},"pos":{"x":1629,"y":279},"firstSpawn":false,"layerId":3,"labelDesc":{"key":"MEDV","description":"Median value of owner-occupied homes in $1000s"}},{"HTML_TAG":"dense-layer","LAYER_TYPE":"Dense","LAYER_NAME":"Dense layer","units":8,"activation":{"name":"ReLu","fullName":"Rectified linear unit","tfName":"relu","description":"Negative values are rounded up to zero.","range":"[0,∞)"},"pos":{"x":1601,"y":688},"firstSpawn":false,"layerId":4}],"layerConnectionConfs":[{"sourceLayerId":4,"targetLayerId":3},{"sourceLayerId":2,"targetLayerId":4},{"sourceLayerId":1,"targetLayerId":2}],"dataSet":{"name":"Boston House Pricing","description":"The Boston House Price data set involves the prediction of a house price in thousands of dollars given details of the house and its neighborhood.","type":"regression","featureDescs":[{"key":"CRIM","description":"Per capita crime rate by town"},{"key":"ZN","description":"Proportion of residential land zoned for lots over 25,000 sq.ft."},{"key":"INDUS","description":"Proportion of nonretail business acres per town"},{"key":"CHAS","description":"Charles River dummy variable (= 1 if tract bounds river; 0 otherwise)"},{"key":"NOX","description":"Nitric oxides concentration (parts per 10 million)"},{"key":"RM","description":"Average number of rooms per dwelling"},{"key":"AGE","description":"Proportion of owner-occupied units built prior to 1940"},{"key":"DIS","description":"Weighted distances to five Boston employment centers"},{"key":"RAD","description":"Index of accessibility to radial highways"},{"key":"TAX","description":"Full-value property-tax rate per $10,000"},{"key":"PTRATIO","description":"Pupil-teacher ratio by town"},{"key":"B","description":"1000(Bk – 0.63)^2 where Bk is the proportion of blacks by town"},{"key":"LSTAT","description":"% lower status of the population"}],"labelDesc":{"key":"MEDV","description":"Median value of owner-occupied homes in $1000s"},"data":[]},"trainOptions":{"learningRate":"0.01","dropoutRate":"0","batchSize":"32","lossFunction":"meanSquaredError","optimizer":"sgd"}}</script></webwriter-neural-network>
```

</details>

## Snippets
Examples and templates that WebWriter inserts as they are: Pima-Indians-Diabetes (`@webwriter/neural-network/snippets/Pima-Indians-Diabetes.html`), Boston-House-Pricing (`@webwriter/neural-network/snippets/Boston-House-Pricing.html`).

*Attributes configure a widget in HTML; properties, methods and events are its JavaScript API. Signals are values a widget publishes; a widget with an id publishes them as `#id[signal]`, which another widget's effect attribute reads. Editing config describes how [WebWriter](https://webwriter.app) treats the widget.*
<!-- webwriter:reference:end -->

---
*Generated with @webwriter/build@1.16.0*
