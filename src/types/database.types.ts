export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          id: string
          actor_id: string | null
          actor_email: string | null
          actor_role: string | null
          action: string
          target_type: string
          target_id: string | null
          details: Json
          created_at: string
        }
        Insert: {
          id?: string
          actor_id?: string | null
          actor_email?: string | null
          actor_role?: string | null
          action: string
          target_type: string
          target_id?: string | null
          details?: Json
          created_at?: string
        }
        Update: {
          id?: string
          actor_id?: string | null
          actor_email?: string | null
          actor_role?: string | null
          action?: string
          target_type?: string
          target_id?: string | null
          details?: Json
          created_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          id: string
          user_id: string | null
          name: string
          email: string
          category: string
          message: string
          status: string
          admin_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          email: string
          category?: string
          message: string
          status?: string
          admin_notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          email?: string
          category?: string
          message?: string
          status?: string
          admin_notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      skincluv_knowledge_cache: {
        Row: {
          id: string
          query_hash: string
          query_text: string
          sources: Json
          created_at: string
          expires_at: string
          hit_count: number
        }
        Insert: {
          id?: string
          query_hash: string
          query_text: string
          sources: Json
          created_at?: string
          expires_at?: string
          hit_count?: number
        }
        Update: {
          id?: string
          query_hash?: string
          query_text?: string
          sources?: Json
          created_at?: string
          expires_at?: string
          hit_count?: number
        }
        Relationships: []
      }
      skincluv_handbook: {
        Row: {
          id: string
          slug: string
          canonical_name: string
          aliases: string[] | null
          category: string
          description: string
          what_it_is_not: string
          workflow: string | null
          is_published: boolean
          last_reviewed: string | null
          created_at: string
        }
        Insert: {
          id?: string
          slug: string
          canonical_name: string
          aliases?: string[] | null
          category: string
          description: string
          what_it_is_not: string
          workflow?: string | null
          is_published?: boolean
          last_reviewed?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          slug?: string
          canonical_name?: string
          aliases?: string[] | null
          category?: string
          description?: string
          what_it_is_not?: string
          workflow?: string | null
          is_published?: boolean
          last_reviewed?: string | null
          created_at?: string
        }
        Relationships: []
      }
      ai_features: {
        Row: {
          credit_cost: number
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        Insert: {
          credit_cost?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          credit_cost?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      ai_feedback: {
        Row: {
          created_at: string
          feedback: number
          id: string
          log_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback: number
          id?: string
          log_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback?: number
          id?: string
          log_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_feedback_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "ai_request_logs"
            referencedColumns: ["id"]
          }
        ]
      }
      ai_request_logs: {
        Row: {
          cost_usd: number | null
          created_at: string
          feature_id: string
          id: string
          input_summary: string | null
          input_tokens: number | null
          latency_ms: number | null
          model_config_id: string
          output_summary: string | null
          output_tokens: number | null
          prompt_version_id: string
          provider_id: string | null
          raw_output: Json
          status: string
          tokens_used: number | null
          user_feedback: number | null
          user_id: string
        }
        Insert: {
          cost_usd?: number | null
          created_at?: string
          feature_id: string
          id?: string
          input_summary?: string | null
          input_tokens?: number | null
          latency_ms?: number | null
          model_config_id: string
          output_summary?: string | null
          output_tokens?: number | null
          prompt_version_id: string
          provider_id?: string | null
          raw_output?: Json
          status: string
          tokens_used?: number | null
          user_feedback?: number | null
          user_id: string
        }
        Update: {
          cost_usd?: number | null
          created_at?: string
          feature_id?: string
          id?: string
          input_summary?: string | null
          input_tokens?: number | null
          latency_ms?: number | null
          model_config_id?: string
          output_summary?: string | null
          output_tokens?: number | null
          prompt_version_id?: string
          provider_id?: string | null
          raw_output?: Json
          status?: string
          tokens_used?: number | null
          user_feedback?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_request_logs_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "ai_features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_request_logs_model_config_id_fkey"
            columns: ["model_config_id"]
            isOneToOne: false
            referencedRelation: "model_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_request_logs_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_request_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_training_datasets: {
        Row: {
          created_at: string
          domain_tags: string[] | null
          feature_slug: string
          id: string
          ideal_response: Json
          is_few_shot_exemplar: boolean | null
          quality_score: number | null
          quality_tier: string
          source_log_id: string | null
          system_prompt: string
          user_input: string
        }
        Insert: {
          created_at?: string
          domain_tags?: string[] | null
          feature_slug: string
          id?: string
          ideal_response: Json
          is_few_shot_exemplar?: boolean | null
          quality_score?: number | null
          quality_tier?: string
          source_log_id?: string | null
          system_prompt: string
          user_input: string
        }
        Update: {
          created_at?: string
          domain_tags?: string[] | null
          feature_slug?: string
          id?: string
          ideal_response?: Json
          is_few_shot_exemplar?: boolean | null
          quality_score?: number | null
          quality_tier?: string
          source_log_id?: string | null
          system_prompt?: string
          user_input?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_training_datasets_source_log_id_fkey"
            columns: ["source_log_id"]
            isOneToOne: false
            referencedRelation: "ai_request_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          metadata: Json
          role: string
          session_id: string
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          metadata?: Json
          role: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          metadata?: Json
          role?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          created_at: string
          id: string
          last_activity: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_activity?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_activity?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_balances: {
        Row: {
          balance: number
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          notes: string | null
          reference_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          notes?: string | null
          reference_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          reference_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      face_scans: {
        Row: {
          analysis_notes: string | null
          area_evaluations: Json | null
          created_at: string
          id: string
          overall_score: number
          product_recommendations: Json | null
          raw_ai_response: Json | null
          skin_concerns: string[] | null
          skin_status_title: string | null
          skin_type: string
          user_id: string
          image_content_hash: string | null
          analysis_version: string
          is_repeat: boolean
        }
        Insert: {
          analysis_notes?: string | null
          area_evaluations?: Json | null
          created_at?: string
          id?: string
          overall_score: number
          product_recommendations?: Json | null
          raw_ai_response?: Json | null
          skin_concerns?: string[] | null
          skin_status_title?: string | null
          skin_type: string
          user_id: string
          image_content_hash?: string | null
          analysis_version?: string
          is_repeat?: boolean
        }
        Update: {
          analysis_notes?: string | null
          area_evaluations?: Json | null
          created_at?: string
          id?: string
          overall_score?: number
          product_recommendations?: Json | null
          raw_ai_response?: Json | null
          skin_concerns?: string[] | null
          skin_status_title?: string | null
          skin_type?: string
          user_id?: string
          image_content_hash?: string | null
          analysis_version?: string
          is_repeat?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "face_scans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredient_scans: {
        Row: {
          brand: string | null
          created_at: string
          id: string
          ingredients_breakdown: Json
          is_safe: boolean
          key_ingredients: string[]
          matched_concerns: string[]
          product_name: string
          raw_ai_response: Json | null
          safety_score: number | null
          user_id: string
        }
        Insert: {
          brand?: string | null
          created_at?: string
          id?: string
          ingredients_breakdown?: Json
          is_safe?: boolean
          key_ingredients?: string[]
          matched_concerns?: string[]
          product_name: string
          raw_ai_response?: Json | null
          safety_score?: number | null
          user_id: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          id?: string
          ingredients_breakdown?: Json
          is_safe?: boolean
          key_ingredients?: string[]
          matched_concerns?: string[]
          product_name?: string
          raw_ai_response?: Json | null
          safety_score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ingredient_scans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      missions: {
        Row: {
          coin_reward: number
          cooldown_hours: number | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          metadata: Json
          name: string
          slug: string
          target_count: number
          type: string
        }
        Insert: {
          coin_reward: number
          cooldown_hours?: number | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json
          name: string
          slug: string
          target_count?: number
          type: string
        }
        Update: {
          coin_reward?: number
          cooldown_hours?: number | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          metadata?: Json
          name?: string
          slug?: string
          target_count?: number
          type?: string
        }
        Relationships: []
      }
      model_configs: {
        Row: {
          api_key_secret: string
          created_at: string
          created_by: string | null
          feature_id: string
          id: string
          is_active: boolean
          model_name: string
          notes: string | null
          parameters: Json
          provider: string
        }
        Insert: {
          api_key_secret: string
          created_at?: string
          created_by?: string | null
          feature_id: string
          id?: string
          is_active?: boolean
          model_name: string
          notes?: string | null
          parameters?: Json
          provider: string
        }
        Update: {
          api_key_secret?: string
          created_at?: string
          created_by?: string | null
          feature_id?: string
          id?: string
          is_active?: boolean
          model_name?: string
          notes?: string | null
          parameters?: Json
          provider?: string
        }
        Relationships: [
          {
            foreignKeyName: "model_configs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_configs_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "ai_features"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string | null
          category: string
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          key_ingredients: string[]
          listing_type: string
          marketplace_url: string | null
          name: string
          price_estimate: string | null
          skin_type_fit: string[]
          sponsor_weight: number
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          key_ingredients?: string[]
          listing_type?: string
          marketplace_url?: string | null
          name: string
          price_estimate?: string | null
          skin_type_fit?: string[]
          sponsor_weight?: number
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          key_ingredients?: string[]
          listing_type?: string
          marketplace_url?: string | null
          name?: string
          price_estimate?: string | null
          skin_type_fit?: string[]
          sponsor_weight?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age_verified_at: string | null
          avatar_url: string | null
          chatbot_consent_updated_at: string | null
          chatbot_face_scan_consent: boolean | null
          chatbot_memory_consent: boolean | null
          chatbot_product_scan_consent: boolean | null
          chatbot_scan_master_consent: boolean | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
          username: string | null
        }
        Insert: {
          age_verified_at?: string | null
          avatar_url?: string | null
          chatbot_consent_updated_at?: string | null
          chatbot_face_scan_consent?: boolean | null
          chatbot_memory_consent?: boolean | null
          chatbot_product_scan_consent?: boolean | null
          chatbot_scan_master_consent?: boolean | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          age_verified_at?: string | null
          avatar_url?: string | null
          chatbot_consent_updated_at?: string | null
          chatbot_face_scan_consent?: boolean | null
          chatbot_memory_consent?: boolean | null
          chatbot_product_scan_consent?: boolean | null
          chatbot_scan_master_consent?: boolean | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      prompt_versions: {
        Row: {
          created_at: string
          created_by: string | null
          feature_id: string
          id: string
          is_active: boolean
          notes: string | null
          system_prompt: string
          user_prompt: string | null
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          feature_id: string
          id?: string
          is_active?: boolean
          notes?: string | null
          system_prompt: string
          user_prompt?: string | null
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          feature_id?: string
          id?: string
          is_active?: boolean
          notes?: string | null
          system_prompt?: string
          user_prompt?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "prompt_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_versions_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "ai_features"
            referencedColumns: ["id"]
          },
        ]
      }
      quota_configs: {
        Row: {
          feature_id: string
          id: string
          monthly_limit: number
          tier_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          feature_id: string
          id?: string
          monthly_limit?: number
          tier_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          feature_id?: string
          id?: string
          monthly_limit?: number
          tier_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quota_configs_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "ai_features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_configs_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_configs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_providers: {
        Row: {
          billing_type: 'prepaid_usd' | 'prepaid_tokens' | 'postpaid_usd' | 'free_tier'
          category: 'llm' | 'search' | 'email' | 'infra' | 'marketing' | 'other'
          created_at: string
          currency: string
          id: string
          is_active: boolean
          name: string
          website_url: string | null
        }
        Insert: {
          billing_type?: 'prepaid_usd' | 'prepaid_tokens' | 'postpaid_usd' | 'free_tier'
          category?: 'llm' | 'search' | 'email' | 'infra' | 'marketing' | 'other'
          created_at?: string
          currency?: string
          id: string
          is_active?: boolean
          name: string
          website_url?: string | null
        }
        Update: {
          billing_type?: 'prepaid_usd' | 'prepaid_tokens' | 'postpaid_usd' | 'free_tier'
          category?: 'llm' | 'search' | 'email' | 'infra' | 'marketing' | 'other'
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          name?: string
          website_url?: string | null
        }
        Relationships: []
      }
      provider_deposits: {
        Row: {
          amount_paid_idr: number
          amount_paid_usd: number | null
          credited_amount_usd: number | null
          credited_tokens: number | null
          effective_rate_idr: number | null
          id: string
          invoice_number: string | null
          notes: string | null
          payment_method: string | null
          provider_id: string
          deposited_at: string
          created_at: string
          created_by: string | null
        }
        Insert: {
          amount_paid_idr: number
          amount_paid_usd?: number | null
          credited_amount_usd?: number | null
          credited_tokens?: number | null
          effective_rate_idr?: number | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          payment_method?: string | null
          provider_id: string
          deposited_at?: string
          created_at?: string
          created_by?: string | null
        }
        Update: {
          amount_paid_idr?: number
          amount_paid_usd?: number | null
          credited_amount_usd?: number | null
          credited_tokens?: number | null
          effective_rate_idr?: number | null
          id?: string
          invoice_number?: string | null
          notes?: string | null
          payment_method?: string | null
          provider_id?: string
          deposited_at?: string
          created_at?: string
          created_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "provider_deposits_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ai_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_topups: {
        Row: {
          amount_idr: number
          amount_usd: number
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          provider: 'gemini' | 'groq' | 'claude' | 'other'
          topped_up_at: string
        }
        Insert: {
          amount_idr: number
          amount_usd: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          provider: 'gemini' | 'groq' | 'claude' | 'other'
          topped_up_at?: string
        }
        Update: {
          amount_idr?: number
          amount_usd?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          provider?: 'gemini' | 'groq' | 'claude' | 'other'
          topped_up_at?: string
        }
        Relationships: []
      }
      quota_usage: {
        Row: {
          feature_id: string
          id: string
          period_end: string
          period_start: string
          subscription_id: string
          used_count: number
          user_id: string
        }
        Insert: {
          feature_id: string
          id?: string
          period_end: string
          period_start: string
          subscription_id: string
          used_count?: number
          user_id: string
        }
        Update: {
          feature_id?: string
          id?: string
          period_end?: string
          period_start?: string
          subscription_id?: string
          used_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quota_usage_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "ai_features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_usage_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quota_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_log: {
        Row: {
          feature_slug: string
          id: string
          requested_at: string
          user_id: string
        }
        Insert: {
          feature_slug: string
          id?: string
          requested_at?: string
          user_id: string
        }
        Update: {
          feature_slug?: string
          id?: string
          requested_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rate_limit_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      skin_profiles: {
        Row: {
          analysis_notes: string
          created_at: string
          id: string
          is_active: boolean
          raw_ai_response: Json
          scan_image_url: string | null
          skin_concerns: string[]
          skin_type: string
          user_id: string
        }
        Insert: {
          analysis_notes?: string
          created_at?: string
          id?: string
          is_active?: boolean
          raw_ai_response?: Json
          scan_image_url?: string | null
          skin_concerns?: string[]
          skin_type: string
          user_id: string
        }
        Update: {
          analysis_notes?: string
          created_at?: string
          id?: string
          is_active?: boolean
          raw_ai_response?: Json
          scan_image_url?: string | null
          skin_concerns?: string[]
          skin_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "skin_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      skincare_ingredients: {
        Row: {
          aliases: string[] | null
          canonical_name: string
          category: string | null
          comedogenic_rating: number | null
          common_functions: string[] | null
          created_at: string
          description: string | null
          id: string
          inci_name: string | null
          incompatible_with: string[] | null
          is_banned_substance: boolean | null
          is_drug_only: boolean | null
          is_verified: boolean | null
          occurrence_count: number | null
          photosensitizing: boolean | null
          pregnancy_safe: boolean | null
          safety_rating: string | null
          updated_at: string
          usage_time: string | null
        }
        Insert: {
          aliases?: string[] | null
          canonical_name: string
          category?: string | null
          comedogenic_rating?: number | null
          common_functions?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          inci_name?: string | null
          incompatible_with?: string[] | null
          is_banned_substance?: boolean | null
          is_drug_only?: boolean | null
          is_verified?: boolean | null
          occurrence_count?: number | null
          photosensitizing?: boolean | null
          pregnancy_safe?: boolean | null
          safety_rating?: string | null
          updated_at?: string
          usage_time?: string | null
        }
        Update: {
          aliases?: string[] | null
          canonical_name?: string
          category?: string | null
          comedogenic_rating?: number | null
          common_functions?: string[] | null
          created_at?: string
          description?: string | null
          id?: string
          inci_name?: string | null
          incompatible_with?: string[] | null
          is_banned_substance?: boolean | null
          is_drug_only?: boolean | null
          is_verified?: boolean | null
          occurrence_count?: number | null
          photosensitizing?: boolean | null
          pregnancy_safe?: boolean | null
          safety_rating?: string | null
          updated_at?: string
          usage_time?: string | null
        }
        Relationships: []
      }
      skincare_product_formulas: {
        Row: {
          brand: string | null
          category: string | null
          created_at: string
          estimated_tokens_saved: number | null
          formula_hash: string
          id: string
          ingredients_breakdown: Json
          ingredients_list: string[] | null
          is_verified: boolean | null
          overall_safety_score: number | null
          product_name: string
          scan_hit_count: number | null
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category?: string | null
          created_at?: string
          estimated_tokens_saved?: number | null
          formula_hash: string
          id?: string
          ingredients_breakdown?: Json
          ingredients_list?: string[] | null
          is_verified?: boolean | null
          overall_safety_score?: number | null
          product_name: string
          scan_hit_count?: number | null
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string | null
          created_at?: string
          estimated_tokens_saved?: number | null
          formula_hash?: string
          id?: string
          ingredients_breakdown?: Json
          ingredients_list?: string[] | null
          is_verified?: boolean | null
          overall_safety_score?: number | null
          product_name?: string
          scan_hit_count?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      subscription_tiers: {
        Row: {
          created_at: string
          features: Json
          features_list: string[] | null
          id: string
          is_active: boolean
          is_popular: boolean
          name: string
          original_price_idr: number | null
          price_idr: number
          promo_badge: string | null
          promo_ends_at: string | null
          slug: string
        }
        Insert: {
          created_at?: string
          features?: Json
          features_list?: string[] | null
          id?: string
          is_active?: boolean
          is_popular?: boolean
          name: string
          original_price_idr?: number | null
          price_idr?: number
          promo_badge?: string | null
          promo_ends_at?: string | null
          slug: string
        }
        Update: {
          created_at?: string
          features?: Json
          features_list?: string[] | null
          id?: string
          is_active?: boolean
          is_popular?: boolean
          name?: string
          original_price_idr?: number | null
          price_idr?: number
          promo_badge?: string | null
          promo_ends_at?: string | null
          slug?: string
        }
        Relationships: []
      }
      compliance_rules: {
        Row: {
          category: string
          created_at: string
          id: string
          is_active: boolean
          match_type: string
          pattern: string
          reason_id: string
          regulation_ref: string
          safe_alternative_id: string
          severity: string
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          is_active?: boolean
          match_type: string
          pattern: string
          reason_id: string
          regulation_ref: string
          safe_alternative_id: string
          severity: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          match_type?: string
          pattern?: string
          reason_id?: string
          regulation_ref?: string
          safe_alternative_id?: string
          severity?: string
          updated_at?: string
        }
        Relationships: []
      }
      brand_widgets: {
        Row: {
          accent_token: string
          brand_name: string
          brand_slug: string
          created_at: string
          id: string
          is_published: boolean
          is_system_demo: boolean
          logo_url: string | null
          owner_user_id: string | null
          updated_at: string
          wa_cs_url: string | null
        }
        Insert: {
          accent_token?: string
          brand_name: string
          brand_slug: string
          created_at?: string
          id?: string
          is_published?: boolean
          is_system_demo?: boolean
          logo_url?: string | null
          owner_user_id?: string | null
          updated_at?: string
          wa_cs_url?: string | null
        }
        Update: {
          accent_token?: string
          brand_name?: string
          brand_slug?: string
          created_at?: string
          id?: string
          is_published?: boolean
          is_system_demo?: boolean
          logo_url?: string | null
          owner_user_id?: string | null
          updated_at?: string
          wa_cs_url?: string | null
        }
        Relationships: []
      }
      brand_widget_products: {
        Row: {
          bpom_nie: string | null
          buy_url: string
          category: string
          created_at: string
          id: string
          inci_list: string[]
          is_active: boolean
          price_idr: number
          product_name: string
          skin_types: string[]
          sort_order: number
          updated_at: string
          widget_id: string
        }
        Insert: {
          bpom_nie?: string | null
          buy_url: string
          category: string
          created_at?: string
          id?: string
          inci_list?: string[]
          is_active?: boolean
          price_idr?: number
          product_name: string
          skin_types?: string[]
          sort_order?: number
          updated_at?: string
          widget_id: string
        }
        Update: {
          bpom_nie?: string | null
          buy_url?: string
          category?: string
          created_at?: string
          id?: string
          inci_list?: string[]
          is_active?: boolean
          price_idr?: number
          product_name?: string
          skin_types?: string[]
          sort_order?: number
          updated_at?: string
          widget_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_widget_products_widget_id_fkey"
            columns: ["widget_id"]
            isOneToOne: false
            referencedRelation: "brand_widgets"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          payment_ref: string | null
          quota_reset_at: string
          started_at: string
          status: string
          tier_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_ref?: string | null
          quota_reset_at: string
          started_at?: string
          status?: string
          tier_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_ref?: string | null
          quota_reset_at?: string
          started_at?: string
          status?: string
          tier_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tripay_callback_logs: {
        Row: {
          amount_received: number | null
          created_at: string
          id: string
          ip_address: string | null
          merchant_ref: string
          raw_payload: Json | null
          status: string | null
          tripay_reference: string | null
        }
        Insert: {
          amount_received?: number | null
          created_at?: string
          id?: string
          ip_address?: string | null
          merchant_ref: string
          raw_payload?: Json | null
          status?: string | null
          tripay_reference?: string | null
        }
        Update: {
          amount_received?: number | null
          created_at?: string
          id?: string
          ip_address?: string | null
          merchant_ref?: string
          raw_payload?: Json | null
          status?: string | null
          tripay_reference?: string | null
        }
        Relationships: []
      }
      tripay_invoices: {
        Row: {
          admin_notes: string | null
          amount_idr: number
          checkout_url: string | null
          created_at: string
          expired_at: string | null
          id: string
          merchant_ref: string
          paid_at: string | null
          pay_url: string | null
          plan: string
          qr_url: string | null
          reference: string | null
          settled_by: string | null
          settlement_type: string | null
          status: string
          total_amount_idr: number | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          amount_idr: number
          checkout_url?: string | null
          created_at?: string
          expired_at?: string | null
          id?: string
          merchant_ref: string
          paid_at?: string | null
          pay_url?: string | null
          plan?: string
          qr_url?: string | null
          reference?: string | null
          settled_by?: string | null
          settlement_type?: string | null
          status?: string
          total_amount_idr?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          amount_idr?: number
          checkout_url?: string | null
          created_at?: string
          expired_at?: string | null
          id?: string
          merchant_ref?: string
          paid_at?: string | null
          pay_url?: string | null
          plan?: string
          qr_url?: string | null
          reference?: string | null
          settled_by?: string | null
          settlement_type?: string | null
          status?: string
          total_amount_idr?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tripay_invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_clinical_memories: {
        Row: {
          clinical_fact: string
          confidence_score: number | null
          created_at: string
          entity: string
          id: string
          is_active: boolean | null
          memory_type: string
          source_feature: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          clinical_fact: string
          confidence_score?: number | null
          created_at?: string
          entity: string
          id?: string
          is_active?: boolean | null
          memory_type: string
          source_feature?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          clinical_fact?: string
          confidence_score?: number | null
          created_at?: string
          entity?: string
          id?: string
          is_active?: boolean | null
          memory_type?: string
          source_feature?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_clinical_memories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_missions: {
        Row: {
          completed_at: string | null
          created_at: string
          current_count: number
          id: string
          is_completed: boolean
          last_activity: string | null
          mission_id: string
          next_available: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_count?: number
          id?: string
          is_completed?: boolean
          last_activity?: string | null
          mission_id: string
          next_available?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_count?: number
          id?: string
          is_completed?: boolean
          last_activity?: string | null
          mission_id?: string
          next_available?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_missions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_missions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      xendit_invoices: {
        Row: {
          amount_idr: number
          coin_amount: number
          created_at: string
          id: string
          invoice_url: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_idr: number
          coin_amount: number
          created_at?: string
          id: string
          invoice_url: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_idr?: number
          coin_amount?: number
          created_at?: string
          id?: string
          invoice_url?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xendit_invoices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      xendit_webhooks: {
        Row: {
          created_at: string
          event_type: string
          id: string
          payload: Json
          processed: boolean
          processed_at: string | null
          xendit_event_id: string
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          payload: Json
          processed?: boolean
          processed_at?: string | null
          xendit_event_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          payload?: Json
          processed?: boolean
          processed_at?: string | null
          xendit_event_id?: string
        }
        Relationships: []
      }
      chat_session_summaries: {
        Row: {
          created_at: string
          id: string
          message_count_at_summary: number
          session_id: string
          summary_text: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message_count_at_summary?: number
          session_id: string
          summary_text: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_count_at_summary?: number
          session_id?: string
          summary_text?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_session_summaries_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_condition_rules: {
        Row: {
          clinical_rationale: string
          condition_flag: string
          created_at: string
          id: string
          ingredient_category: string
          is_active: boolean
          risk_title: string
          safe_alternative: string | null
          severity: string
          source_ref: string | null
          updated_at: string
        }
        Insert: {
          clinical_rationale: string
          condition_flag: string
          created_at?: string
          id?: string
          ingredient_category: string
          is_active?: boolean
          risk_title: string
          safe_alternative?: string | null
          severity: string
          source_ref?: string | null
          updated_at?: string
        }
        Update: {
          clinical_rationale?: string
          condition_flag?: string
          created_at?: string
          id?: string
          ingredient_category?: string
          is_active?: boolean
          risk_title?: string
          safe_alternative?: string | null
          severity?: string
          source_ref?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ingredient_interactions: {
        Row: {
          bpom_warning: string | null
          clinical_action: string
          created_at: string
          id: string
          ingredient_a: string
          ingredient_b: string
          is_verified: boolean
          risk_description: string
          risk_title: string
          severity: string
          updated_at: string
        }
        Insert: {
          bpom_warning?: string | null
          clinical_action: string
          created_at?: string
          id?: string
          ingredient_a: string
          ingredient_b: string
          is_verified?: boolean
          risk_description: string
          risk_title: string
          severity: string
          updated_at?: string
        }
        Update: {
          bpom_warning?: string | null
          clinical_action?: string
          created_at?: string
          id?: string
          ingredient_a?: string
          ingredient_b?: string
          is_verified?: boolean
          risk_description?: string
          risk_title?: string
          severity?: string
          updated_at?: string
        }
        Relationships: []
      }
      market_skin_product_correlations: {
        Row: {
          associated_ingredients: string[] | null
          brand: string | null
          category: string | null
          id: string
          last_occurred_at: string
          occurrence_count: number
          product_name: string
          skin_concern: string
          skin_type: string | null
          source_feature: string
        }
        Insert: {
          associated_ingredients?: string[] | null
          brand?: string | null
          category?: string | null
          id?: string
          last_occurred_at?: string
          occurrence_count?: number
          product_name: string
          skin_concern: string
          skin_type?: string | null
          source_feature: string
        }
        Update: {
          associated_ingredients?: string[] | null
          brand?: string | null
          category?: string | null
          id?: string
          last_occurred_at?: string
          occurrence_count?: number
          product_name?: string
          skin_concern?: string
          skin_type?: string | null
          source_feature?: string
        }
        Relationships: []
      }
      mission_progress_events: {
        Row: {
          action: string
          created_at: string | null
          id: string
          reference_id: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          reference_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          reference_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      search_providers: {
        Row: {
          api_key_secret: string
          base_url: string
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          name: string
          priority: number
          updated_at: string
        }
        Insert: {
          api_key_secret: string
          base_url: string
          created_at?: string
          display_name: string
          id?: string
          is_active?: boolean
          name: string
          priority?: number
          updated_at?: string
        }
        Update: {
          api_key_secret?: string
          base_url?: string
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          name?: string
          priority?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      active_subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          payment_ref: string | null
          price_idr: number
          quota_reset_at: string
          started_at: string
          status: string
          tier_features: Json
          tier_id: string
          tier_name: string
          tier_slug: string
          user_id: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "subscription_tiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_balances: {
        Row: {
          average_effective_rate_idr: number | null
          billing_type: 'prepaid_usd' | 'prepaid_tokens' | 'postpaid_usd' | 'free_tier'
          currency: string
          provider_id: string
          provider_name: string
          remaining_balance: number | null
          total_cost_usd: number
          total_credited_tokens: number
          total_credited_usd: number
          total_paid_idr: number
          total_tokens_used: number
        }
        Relationships: []
      }
    }
    Functions: {
      can_publish_brand_widget: {
        Args: {
          p_user_id: string
        }
        Returns: boolean
      }
      get_public_brand_widget: {
        Args: {
          p_brand_slug: string
        }
        Returns: Json
      }
      process_tripay_payment: {
        Args: {
          p_amount_received: number
          p_merchant_ref: string
          p_tripay_reference: string | null
        }
        Returns: Json
      }
      get_user_dashboard_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_face_scan_chat_context: {
        Args: {
          p_scan_id: string
        }
        Returns: Json
      }
      get_chatbot_user_context: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      match_clinical_condition_rules: {
        Args: {
          p_condition_flags: string[]
          p_ingredient_categories: string[]
        }
        Returns: Json
      }
      set_chatbot_scan_consent: {
        Args: {
          p_master: boolean
          p_face?: boolean
          p_product?: boolean
        }
        Returns: Json
      }
      admin_adjust_user_coins: {
        Args: {
          p_target_user_id: string
          p_amount: number
          p_reason?: string
        }
        Returns: number
      }
      admin_set_user_role: {
        Args: {
          p_target_user_id: string
          p_role: string
        }
        Returns: boolean
      }
      claim_mission: { Args: { p_mission_slug: string }; Returns: Json }
      consume_rate_limit: {
        Args: {
          p_feature_slug: string
          p_max_requests?: number
          p_user_id: string
          p_window_seconds?: number
        }
        Returns: boolean
      }
      credit_coins: {
        Args: {
          p_amount: number
          p_mission_id: string
          p_notes?: string
          p_user_id: string
        }
        Returns: undefined
      }
      deduct_coins: {
        Args: { p_amount: number; p_reference_id: string; p_user_id: string }
        Returns: boolean
      }
      deduct_quota: {
        Args: {
          p_feature_id: string
          p_subscription_id: string
          p_user_id: string
        }
        Returns: boolean
      }
      get_decrypted_secret: { Args: { secret_name: string }; Returns: string }
      get_market_intelligence_stats: { Args: never; Returns: Json }
      get_market_correlations: {
        Args: { p_concern?: string }
        Returns: {
          id: string
          skin_concern: string
          skin_type: string
          product_name: string
          brand: string | null
          category: string | null
          associated_ingredients: string[]
          source_feature: string
          occurrence_count: number
          last_occurred_at: string
        }[]
      }
      record_market_correlation: {
        Args: {
          p_skin_concern: string
          p_skin_type?: string
          p_product_name: string
          p_brand?: string
          p_category?: string
          p_ingredients?: string[]
          p_source_feature: string
        }
        Returns: undefined
      }
      ingest_ingredient_scan_knowledge: {
        Args: {
          p_brand: string
          p_formula_hash: string
          p_ingredients: Json
          p_product_name: string
          p_safety_score: number
        }
        Returns: string
      }
      is_admin: { Args: never; Returns: boolean }
      record_formula_cache_hit: {
        Args: { p_formula_id: string; p_tokens_saved?: number }
        Returns: undefined
      }
      record_mission_progress: {
        Args: {
          p_action: string
          p_count?: number
          p_reference_id?: string | null
          p_user_id: string
        }
        Returns: Json
      }
      rollback_deduction: {
        Args: {
          p_coin_amount?: number
          p_coin_ref?: string
          p_feature_id: string
          p_mode: string
          p_subscription_id: string
          p_user_id: string
        }
        Returns: undefined
      }
      set_vault_secret: {
        Args: {
          secret_description?: string
          secret_name: string
          secret_value: string
        }
        Returns: string
      }
      track_daily_login: { Args: never; Returns: Json }
      track_profile_completion: { Args: never; Returns: Json }
      delete_user_face_scans_only: {
        Args: {
          p_user_id: string
        }
        Returns: Json
      }
      delete_user_account: {
        Args: {
          p_user_id: string
          p_confirmation: string
        }
        Returns: Json
      }
      record_admin_audit_log: {
        Args: {
          p_action: string
          p_target_type: string
          p_target_id?: string | null
          p_details?: Json
        }
        Returns: string
      }
      record_ai_feedback: {
        Args: {
          p_log_id: string
          p_feedback: number
        }
        Returns: boolean
      }
      admin_manual_settle_invoice: {
        Args: {
          p_merchant_ref: string
          p_notes: string
        }
        Returns: Json
      }
      admin_manual_create_and_settle_pass: {
        Args: {
          p_user_id: string
          p_plan: string
          p_notes: string
        }
        Returns: Json
      }
      cs_get_customer_summary: {
        Args: {
          p_target_user_id: string
        }
        Returns: Json
      }
      get_chatbot_scans_by_period: {
        Args: {
          p_start_date: string
          p_end_date: string
          p_tz_offset_minutes?: number
        }
        Returns: Json
      }
      get_my_roles: {
        Args: never
        Returns: string[]
      }
      has_role: {
        Args: {
          p_role: string
        }
        Returns: boolean
      }
      is_super_admin: {
        Args: never
        Returns: boolean
      }
      has_business_role: {
        Args: never
        Returns: boolean
      }
      has_users_crm_role: {
        Args: never
        Returns: boolean
      }
      has_tech_config_role: {
        Args: never
        Returns: boolean
      }
      has_ai_hub_role: {
        Args: never
        Returns: boolean
      }
      has_any_staff_role: {
        Args: never
        Returns: boolean
      }
      cs_list_customers: {
        Args: {
          p_search?: string | null
          p_tier?: string
          p_role?: string
          p_limit?: number
          p_offset?: number
        }
        Returns: Json
      }
      admin_get_ai_request_logs: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_status?: string
          p_feature_slug?: string
          p_search?: string | null
          p_include_background?: boolean
        }
        Returns: Json
      }
      get_admin_financial_summary: {
        Args: {
          p_start?: string | null
          p_end?: string | null
          p_prev_start?: string | null
          p_prev_end?: string | null
        }
        Returns: Json
      }
      admin_get_health_telemetry_24h: {
        Args: never
        Returns: Json
      }
      admin_get_sintesis_funnel_summary: {
        Args: never
        Returns: Json
      }
      evaluate_compliance_text: {
        Args: { p_input: string }
        Returns: {
          rule_id: string
          matched_snippet: string
          category: string
          severity: string
          regulation_ref: string
          reason_id: string
          safe_alternative_id: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
