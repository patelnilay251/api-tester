'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ReactFlow, useNodesState, useEdgesState, addEdge, Connection, Edge, Node } from '@xyflow/react';
import { Plus, RotateCcw, Moon, Sun, Menu, X, Settings, Info, Github, Coffee, Clock } from 'lucide-react';

import ApiRequestNode from '@/components/ApiRequestNode';
import ResponseNode from '@/components/ResponseNode';
import { useTheme } from '@/contexts/ThemeContext';
import { useEnv } from '@/contexts/EnvContext';
import { useHistoryLog } from '@/contexts/HistoryContext';
import { RequestData, ResponseData, Assertion, AssertionResult } from '@/types';
import useAppStore from '@/store/appStore';

import '@xyflow/react/dist/style.css';
import AgentChatBar from '@/components/chat/AgentChatBar';
import { setAgentContextProvider, setAgentActionApplier } from '@/lib/agentBridge';
import type { CanvasContextPayload, CanvasAction } from '@/types/agent';
import ContextPanel from '@/components/chat/ContextPanel';

interface ApiRequestNodeData extends Record<string, unknown> {
  label: string;
  name?: string;
  initialRequest?: RequestData;
  onRequestSent: (
    nodeId: string,
    requestData: RequestData,
    response: ResponseData,
    meta?: { assertions?: Assertion[]; results?: AssertionResult[] }
  ) => void;
  onDelete: (nodeId: string) => void;
  onNameChange?: (nodeId: string, newName: string) => void;
}

interface ResponseNodeData extends Record<string, unknown> {
  response: ResponseData;
  requestData: RequestData;
  assertions?: Assertion[];
  assertionResults?: AssertionResult[];
  name?: string;
  onDelete?: (nodeId: string) => void;
  onNameChange?: (nodeId: string, newName: string) => void;
}

type AppNode = Node<ApiRequestNodeData, 'apiRequest'> | Node<ResponseNodeData, 'response'>;

const nodeTypes = {
  apiRequest: ApiRequestNode,
  response: ResponseNode,
};

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const env = useEnv();
  const historyLog = useHistoryLog();
  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [nodeId, setNodeId] = useState(0);
  const [nodeNames, setNodeNames] = useState<Record<string, string>>({});
  const isMenuOpen = useAppStore((s) => s.isMenuOpen);
  const setIsMenuOpen = useAppStore((s) => s.setIsMenuOpen);
  const isChatOpen = useAppStore((s) => s.isChatOpen);
  const openChat = useAppStore((s) => s.openChat);
  const closeChat = useAppStore((s) => s.closeChat);
  // Chat/Context model and message handling moved into components
  const isContextOpen = useAppStore((s) => s.isContextOpen);
  const openContext = useAppStore((s) => s.openContext);
  const closeContext = useAppStore((s) => s.closeContext);
  // Streaming state and refs moved into components
  // compact: remove unused interaction marker to satisfy lint
  const isEnvOpen = useAppStore((s) => s.isEnvOpen);
  const setIsEnvOpen = useAppStore((s) => s.setIsEnvOpen);
  const isHistoryOpen = useAppStore((s) => s.isHistoryOpen);
  const setIsHistoryOpen = useAppStore((s) => s.setIsHistoryOpen);
  const activeFlowId = useAppStore((s) => s.activeFlowId);
  const setActiveFlowId = useAppStore((s) => s.setActiveFlowId);


  // Track last-known request/response per node to provide LLM context and enable send actions
  const [nodeMeta, setNodeMeta] = useState<Record<string, {
    lastRequest?: RequestData;
    lastResponse?: ResponseData;
    assertions?: Assertion[];
    name?: string;
  }>>({});
  // Refs to always have the latest state in async handlers
  const nodesRef = useRef<AppNode[]>(nodes);
  const nodeMetaRef = useRef<typeof nodeMeta>(nodeMeta);
  const nodeNamesRef = useRef<Record<string, string>>(nodeNames);
  useEffect(() => { nodesRef.current = nodes; }, [nodes]);
  useEffect(() => { nodeMetaRef.current = nodeMeta; }, [nodeMeta]);
  useEffect(() => { nodeNamesRef.current = nodeNames; }, [nodeNames]);


  const handleNameChange = useCallback((nodeId: string, newName: string) => {
    try { fetch('/api/client-actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'rename_node', flowId: activeFlowId, payload: { nodeId, newName } }) }); } catch { }
    setNodeNames(prev => ({
      ...prev,
      [nodeId]: newName
    }));
    setNodeMeta(prev => ({ ...prev, [nodeId]: { ...(prev[nodeId] || {}), name: newName } }));
  }, [activeFlowId]);

  const handleDeleteNode = useCallback((nodeId: string) => {
    console.log('Deleting node:', nodeId);
    try { fetch('/api/client-actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'delete_node_cascade', flowId: activeFlowId, payload: { nodeId } }) }); } catch { }

    // Use a ref to coordinate between the two state updates
    let nodesToDelete: Set<string>;

    setEdges((currentEdges) => {
      // Fi