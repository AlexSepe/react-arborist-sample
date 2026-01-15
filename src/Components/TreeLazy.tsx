import { useState, useRef } from "react";
import { Tree, TreeApi, type NodeRendererProps } from "react-arborist";
import AutoSizer from "react-virtualized-auto-sizer";

import "./TreeLazy.css";

// 1. Definição do Tipo
interface TreeNode {
  id: string;
  name: string;
  isLeaf: boolean;
  children?: TreeNode[];
  isLoading?: boolean;
  isLoaded?: boolean;
}

const INITIAL_DATA: TreeNode[] = [
  { id: "1", name: "Documentos", isLeaf: false, children: [] },
  { id: "2", name: "Imagens", isLeaf: false, children: [] },
  { id: "3", name: "config.json", isLeaf: true },
];

export default function LazyTree() {
  const [data, setData] = useState<TreeNode[]>(INITIAL_DATA);
  const treeRef = useRef<TreeApi<TreeNode> | null>(null);

  // Simulação de busca na API
  const fetchChildrenFromAPI = async (id: string): Promise<TreeNode[]> => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return [
      { id: `child-${id}-1`, name: `Sub-item ${id}.1`, isLeaf: true },
      {
        id: `child-${id}-2`,
        name: `Pasta ${id}.2`,
        isLeaf: false,
        children: [],
      },
    ];
  };

  // 3. Função para atualizar o nó profundamente
  const updateNodeInTree = (
    nodes: TreeNode[],
    id: string,
    changes: Partial<TreeNode>
  ): TreeNode[] => {
    return nodes.map((node) => {
      if (node.id === id) {
        return { ...node, ...changes };
      }
      if (node.children) {
        return {
          ...node,
          children: updateNodeInTree(node.children, id, changes),
        };
      }
      return node;
    });
  };

  // 4. Lógica de Toggle com "Force Open"
  const handleToggle = async (id: string) => {
    // Encontrar o nó no estado atual
    const findNode = (nodes: TreeNode[]): TreeNode | undefined => {
      for (const n of nodes) {
        if (n.id === id) return n;
        if (n.children) {
          const found = findNode(n.children);
          if (found) return found;
        }
      }
    };

    const node = findNode(data);

    if (node?.isLoaded) {
      return; // Já carregado, nada a fazer
    }
    node!.isLoaded = true; // Marca como carregado

    // Se o nó precisa carregar filhos
    if (
      node &&
      !node.isLeaf &&
      (!node.children || node.children.length === 0)
    ) {
      // Inicia loading
      setData((prev) => updateNodeInTree(prev, id, { isLoading: true }));

      const newChildren = await fetchChildrenFromAPI(id);

      // Atualiza dados e finaliza loading
      setData((prev) =>
        updateNodeInTree(prev, id, {
          children: newChildren,
          isLoading: false,
        })
      );

      // SOLUÇÃO DO CLIQUE DUPLO:
      // Aguarda o React processar o estado e força a abertura via API
      setTimeout(() => {
        treeRef.current?.open(id);
      }, 50);
    }
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <header style={{ padding: "10px", background: "#333" }}>
        Meu Gerenciador
      </header>

      <div style={{ flex: 1, minHeight: 0 }}>
        {" "}
        {/* Importante: minHeight: 0 permite flex shrink */}
        <AutoSizer>
          {({ height, width }) => (
            <Tree<TreeNode>
              data={data}
              ref={treeRef}
              width={width} // Largura dinâmica do AutoSizer
              height={height} // Altura dinâmica do AutoSizer
              onToggle={handleToggle}
              rowHeight={35}
              padding={15}
              disableDrag={true}
            >
              {NodeRenderer}
            </Tree>
          )}
        </AutoSizer>
      </div>
    </div>
  );
}

// 5. Renderizador do Nó
function NodeRenderer({
  node,
  style,
  dragHandle,
}: NodeRendererProps<TreeNode>) {
  //const { isLoading } = node.data;
  const { isLoaded } = node.data;
  // Cores baseadas no estado do nó
  const getBackgroundColor = () => {
    if (node.isSelected) return "#264f78"; // Azul escuro estilo VS Code
    if (node.isFocused) return "#37373d"; // Cinza leve para o foco do teclado
    return "transparent";
  };

  return (
    <div
      className={`node-container ${
        node.isSelected
          ? "node-container-selected"
          : node.isFocused
          ? "node-container-focused"
          : "node-container-default"
      } ${node.isFocused && !node.isSelected ? "node-container-outlined" : ""}`}
      style={{
        ...style,
        height: "100%",
        display: "flex",
        alignItems: "center",
        //paddingLeft: "10px",
        cursor: "pointer",
        // Aplicando o destaque dinâmico
        //backgroundColor: getBackgroundColor(),
        //color: node.isSelected ? "#fff" : "#ccc",
        //outline: node.isFocused && !node.isSelected ? "1px solid #007acc" : "none",
        borderRadius: "2px",
        transition: "background-color 0.1s ease",
      }}
      ref={dragHandle}
      onClick={() => node.select()} // Garante a seleção ao clicar no corpo do nó
      onDoubleClick={() => node.isInternal && node.toggle()}
    >
      <div
        className="node-content"
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          whiteSpace: "nowrap",
          width: "100%",
        }}
      >
        <div
          className="node-button content-item"
          style={{ flexShrink: 0 }} // Impede o ícone de amassar
          onClick={() => node.isInternal && node.toggle()}
        >
          {node.isLeaf ? (
            " "
          ) : isLoaded && node.isOpen ? (
            <svg
              className="node-button-svgcaret"
              focusable="false"
              aria-hidden="true"
              viewBox="0 0 24 24"
            >
              <path d="M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z"></path>
            </svg>
          ) : (
            <svg
              className="node-button-svgcaret"
              focusable="false"
              aria-hidden="true"
              viewBox="0 0 24 24"
            >
              <path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"></path>
            </svg>
          )}
        </div>

        <div
          className="node-icon content-item"
          style={{ flexShrink: 0 }} // Impede o ícone de amassar
        >
          {node.isLeaf ? "📄" : isLoaded && node.isOpen ? "📂" : "📁"}
        </div>
        <div
          className="node-text content-item"
          style={{
            marginLeft: "5px",
            overflow: "hidden",
            textOverflow: "ellipsis", // Adiciona "..." se o texto for muito longo
            flex: 1,
          }}
        >
          <span title={node.data.name}>{node.data.name}</span>
        </div>
      </div>
    </div>
  );
}

//<svg class="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-vcryad" focusable="false" aria-hidden="true" viewBox="0 0 24 24"><path d="M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z"></path></svg>
//<svg class="MuiSvgIcon-root MuiSvgIcon-fontSizeMedium css-vcryad" focusable="false" aria-hidden="true" viewBox="0 0 24 24"><path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"></path></svg>
