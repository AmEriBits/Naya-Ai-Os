import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type Tab = "home" | "shop" | "orders" | "credit" | "more";

const colors = {
  background: "#F5F1E8",
  surface: "#FFFFFF",
  text: "#29343A",
  muted: "#6B7871",
  green: "#163B35",
  deepGreen: "#102D28",
  greenSoft: "#E6EFE8",
  greenLine: "#DDE8E0",
  gold: "#D9A85B",
  goldSoft: "#F6EBD4",
  coral: "#C76B59",
  line: "#E9E9E2",
  pale: "#FAF9F5",
};

const products = [
  {
    id: "tomatoes",
    name: "Fresh tomatoes",
    detail: "1 kg · locally sourced",
    price: 1200,
    icon: "🍅",
    tint: "#FBE9DF",
    category: "Produce",
  },
  {
    id: "rice",
    name: "Long grain rice",
    detail: "5 kg · family size",
    price: 18500,
    icon: "🌾",
    tint: "#F6EBD4",
    category: "Pantry",
  },
  {
    id: "spinach",
    name: "Fresh spinach",
    detail: "500 g · market fresh",
    price: 1000,
    icon: "🥬",
    tint: "#E6EFE8",
    category: "Produce",
  },
  {
    id: "eggs",
    name: "Farm eggs",
    detail: "1 crate · 30 pieces",
    price: 6200,
    icon: "🥚",
    tint: "#F7F0E4",
    category: "Dairy & eggs",
  },
  {
    id: "oil",
    name: "Vegetable oil",
    detail: "2 litres · cooking",
    price: 8500,
    icon: "🫒",
    tint: "#EAF0DF",
    category: "Pantry",
  },
  {
    id: "oranges",
    name: "Sweet oranges",
    detail: "6 pieces · seasonal",
    price: 2400,
    icon: "🍊",
    tint: "#F9EBDD",
    category: "Produce",
  },
];

const householdTabs: { id: Tab; label: string; glyph: string }[] = [
  { id: "home", label: "Home", glyph: "⌂" },
  { id: "shop", label: "Shop", glyph: "⌕" },
  { id: "orders", label: "Orders", glyph: "▤" },
  { id: "credit", label: "Credit", glyph: "◉" },
  { id: "more", label: "More", glyph: "•••" },
];

function formatMoney(value: number) {
  return `₦${value.toLocaleString("en-NG")}`;
}

function SectionTitle({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onPress}>
          <Text style={styles.textAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Glyph({ value, active = false }: { value: string; active?: boolean }) {
  return (
    <Text style={[styles.glyph, active && styles.glyphActive]}>{value}</Text>
  );
}

export default function MobileHome() {
  const [tab, setTab] = useState<Tab>("home");
  const [aiOpen, setAiOpen] = useState(false);
  const [basketOpen, setBasketOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [aiMessage, setAiMessage] = useState("");
  const [moreDetail, setMoreDetail] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<string[]>(["No pork"]);
  const [paymentChoice, setPaymentChoice] = useState("GoShop Pay now");
  const [checkoutSaved, setCheckoutSaved] = useState(false);

  const tabs = householdTabs;
  const cartCount = Object.values(cart).reduce(
    (sum, quantity) => sum + quantity,
    0,
  );
  const cartTotal = products.reduce(
    (sum, product) => sum + product.price * (cart[product.id] ?? 0),
    0,
  );
  const categories = ["All", "Produce", "Pantry", "Dairy & eggs"];
  const filteredProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          (category === "All" || product.category === category) &&
          `${product.name} ${product.detail}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [category, search],
  );

  const go = (nextTab: Tab) => {
    setTab(nextTab);
    if (nextTab !== "more") setMoreDetail(null);
  };
  const addToCart = (id: string, increment: number) => {
    setCheckoutSaved(false);
    setCart((current) => ({
      ...current,
      [id]: Math.max(0, (current[id] ?? 0) + increment),
    }));
  };

  const Header = () => (
    <View style={styles.header}>
      <Image
        source={require("../assets/goshop-wordmark.png")}
        accessibilityLabel="GoShop"
        resizeMode="contain"
        style={styles.wordmark}
      />
      <View style={styles.headerActions}>
        <Pressable
          style={styles.headerIconButton}
          accessibilityLabel="Notifications"
          onPress={() => go("more")}
        >
          <Text style={styles.headerGlyph}>♧</Text>
          <View style={styles.notificationDot} />
        </Pressable>
        <Pressable
          style={styles.avatar}
          accessibilityLabel="Open household settings"
          onPress={() => go("more")}
        >
          <Text style={styles.avatarText}>A</Text>
        </Pressable>
      </View>
    </View>
  );

  const BottomNav = () => (
    <View style={styles.bottomNav}>
      {tabs.map((item) => {
        const active = tab === item.id;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => go(item.id)}
            style={styles.navItem}
          >
            <View
              style={[styles.navIconWrap, active && styles.navIconWrapActive]}
            >
              <Glyph value={item.glyph} active={active} />
              {item.id === "shop" && cartCount > 0 ? (
                <View style={styles.cartDot}>
                  <Text style={styles.cartDotText}>{cartCount}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const HomeScreen = () => (
    <ScrollView
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.greeting}>
        Good morning, Adaeze! <Text style={styles.wave}>✦</Text>
      </Text>
      <Text style={styles.subGreeting}>Your household, our priority.</Text>

      <Pressable style={styles.aiCard} onPress={() => setAiOpen(true)}>
        <View style={styles.aiOrb}>
          <Text style={styles.aiOrbText}>✦</Text>
        </View>
        <View style={styles.aiCardText}>
          <Text style={styles.aiEyebrow}>MARKETMATE AI</Text>
          <Text style={styles.aiTitle}>
            A little help with your market run?
          </Text>
          <Text style={styles.aiCopy}>
            Plan a meal, find an item, or make a list.
          </Text>
        </View>
        <Text style={styles.aiArrow}>↗</Text>
      </Pressable>

      <SectionTitle
        title="Quick actions"
        action="See all"
        onPress={() => go("more")}
      />
      <View style={styles.quickGrid}>
        {[
          { label: "Shop", glyph: "⌕", tint: "#E6EFE8", tab: "shop" as Tab },
          {
            label: "My list",
            glyph: "☷",
            tint: "#F6EBD4",
            tab: "shop" as Tab,
          },
          {
            label: "Orders",
            glyph: "▤",
            tint: "#F5E5DF",
            tab: "orders" as Tab,
          },
          {
            label: "Credit",
            glyph: "◉",
            tint: "#E9ECE3",
            tab: "credit" as Tab,
          },
        ].map((item) => (
          <Pressable
            key={item.label}
            style={styles.quickAction}
            onPress={() => go(item.tab)}
          >
            <View style={[styles.quickIcon, { backgroundColor: item.tint }]}>
              <Glyph value={item.glyph} />
            </View>
            <Text style={styles.quickLabel}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.marketBanner} onPress={() => go("shop")}>
        <View style={styles.marketBannerCopy}>
          <Text style={styles.bannerEyebrow}>SHOP THOUGHTFULLY</Text>
          <Text style={styles.bannerTitle}>
            Fresh choices.{"\n"}Clearer prices.
          </Text>
          <Text style={styles.bannerLink}>Explore the market →</Text>
        </View>
        <Text style={styles.produceArt}>🥬🍅</Text>
        <View style={styles.bannerSparkle}>
          <Text style={styles.bannerSparkleText}>✦</Text>
        </View>
      </Pressable>

      <SectionTitle
        title="Your household"
        action="Manage"
        onPress={() => go("more")}
      />
      <Pressable style={styles.householdCard} onPress={() => go("more")}>
        <View style={styles.memberStack}>
          <View style={[styles.memberFace, styles.memberFaceOne]}>
            <Text style={styles.memberFaceText}>A</Text>
          </View>
          <View style={[styles.memberFace, styles.memberFaceTwo]}>
            <Text style={styles.memberFaceText}>K</Text>
          </View>
          <View style={[styles.memberFace, styles.memberFaceThree]}>
            <Text style={styles.memberFaceText}>M</Text>
          </View>
        </View>
        <View style={styles.householdCopy}>
          <Text style={styles.householdName}>The Adeyemi home</Text>
          <Text style={styles.householdDetail}>
            3 members · shared market list
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <SectionTitle
        title="Order activity"
        action="All orders"
        onPress={() => go("orders")}
      />
      <View style={styles.orderCard}>
        <View style={styles.orderTopline}>
          <Text style={styles.orderTag}>RECENT REQUEST</Text>
          <Text style={styles.statusPill}>Quote ready</Text>
        </View>
        <Text style={styles.orderTitle}>Weekend groceries</Text>
        <Text style={styles.orderMeta}>
          3 vendor offers · updated 12 min ago
        </Text>
        <View style={styles.orderDivider} />
        <Pressable style={styles.orderAction} onPress={() => go("orders")}>
          <Text style={styles.orderActionText}>Compare offers</Text>
          <Text style={styles.orderActionArrow}>→</Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  const ShopScreen = () => (
    <ScrollView
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenEyebrow}>MARKETPLACE</Text>
      <View style={styles.shopHeadingRow}>
        <Text style={styles.screenTitle}>Shop for home</Text>
        <Pressable
          style={styles.cartButton}
          onPress={() => setBasketOpen(true)}
        >
          <Text style={styles.cartButtonGlyph}>▤</Text>
          {cartCount > 0 ? (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>
      <Text style={styles.screenSubtitle}>
        Discover essentials from trusted local shops.
      </Text>
      <View style={styles.searchBox}>
        <Text style={styles.searchGlyph}>⌕</Text>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search products or groceries"
          placeholderTextColor="#879089"
          style={styles.searchInput}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
      >
        {categories.map((item) => (
          <Pressable
            key={item}
            onPress={() => setCategory(item)}
            style={[
              styles.categoryChip,
              category === item && styles.categoryChipActive,
            ]}
          >
            <Text
              style={[
                styles.categoryChipText,
                category === item && styles.categoryChipTextActive,
              ]}
            >
              {item}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <SectionTitle
        title="Popular this week"
        action="Compare all"
        onPress={() => go("orders")}
      />
      <View style={styles.productGrid}>
        {filteredProducts.map((product) => (
          <View key={product.id} style={styles.productCard}>
            <View
              style={[styles.productImage, { backgroundColor: product.tint }]}
            >
              <Text style={styles.productEmoji}>{product.icon}</Text>
              <Pressable style={styles.favoriteDot}>
                <Text style={styles.favoriteGlyph}>♡</Text>
              </Pressable>
            </View>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.productDetail}>{product.detail}</Text>
            <View style={styles.productBottom}>
              <View>
                <Text style={styles.productPrice}>
                  {formatMoney(product.price)}
                </Text>
                <Text style={styles.productVendor}>Local shops · from</Text>
              </View>
              <Pressable
                accessibilityLabel={`Add ${product.name} to basket`}
                onPress={() => addToCart(product.id, 1)}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>
                  {(cart[product.id] ?? 0) > 0 ? `+${cart[product.id]}` : "+"}
                </Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>
      {cartCount > 0 ? (
        <View style={styles.cartSummary}>
          <View>
            <Text style={styles.cartSummaryLabel}>
              {cartCount} items in your basket
            </Text>
            <Text style={styles.cartSummaryTotal}>
              {formatMoney(cartTotal)}
            </Text>
          </View>
          <Pressable
            style={styles.cartSummaryButton}
            onPress={() => setBasketOpen(true)}
          >
            <Text style={styles.cartSummaryButtonText}>Review basket →</Text>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
  );

  const OrdersScreen = () => (
    <ScrollView
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenEyebrow}>YOUR SHOPPING</Text>
      <Text style={styles.screenTitle}>Orders & lists</Text>
      <Text style={styles.screenSubtitle}>
        Keep requests, quotes, and deliveries together.
      </Text>
      <View style={styles.ordersSummary}>
        <View>
          <Text style={styles.summaryLabel}>ACTIVE REQUESTS</Text>
          <Text style={styles.summaryValue}>1</Text>
        </View>
        <View style={styles.summarySeparator} />
        <View>
          <Text style={styles.summaryLabel}>SAVED LISTS</Text>
          <Text style={styles.summaryValue}>2</Text>
        </View>
        <Pressable style={styles.newListButton} onPress={() => go("shop")}>
          <Text style={styles.newListPlus}>＋</Text>
          <Text style={styles.newListText}>New</Text>
        </Pressable>
      </View>
      <SectionTitle title="In progress" />
      <View style={styles.orderCard}>
        <View style={styles.orderTopline}>
          <Text style={styles.orderTag}>REQUEST · #GS-2048</Text>
          <Text style={styles.statusPill}>Quote ready</Text>
        </View>
        <Text style={styles.orderTitle}>Weekend groceries</Text>
        <Text style={styles.orderMeta}>8 items · 3 vendor offers · today</Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressStep, styles.progressStepDone]} />
          <View style={[styles.progressStep, styles.progressStepDone]} />
          <View style={styles.progressStep} />
          <View style={styles.progressStep} />
        </View>
        <View style={styles.progressLabels}>
          <Text style={styles.progressLabel}>Request sent</Text>
          <Text style={styles.progressLabel}>Compare quotes</Text>
          <Text style={styles.progressLabel}>Payment</Text>
          <Text style={styles.progressLabel}>Delivery</Text>
        </View>
        <View style={styles.orderDivider} />
        <Pressable style={styles.orderAction} onPress={() => go("shop")}>
          <Text style={styles.orderActionText}>Review vendor offers</Text>
          <Text style={styles.orderActionArrow}>→</Text>
        </Pressable>
      </View>
      <SectionTitle
        title="Saved shopping lists"
        action="Create list"
        onPress={() => go("shop")}
      />
      {[
        {
          title: "Home staples",
          subtitle: "12 items · shared with 2 members",
          icon: "☷",
          tone: styles.listIconGreen,
        },
        {
          title: "Weekend breakfast",
          subtitle: "6 items · updated yesterday",
          icon: "☼",
          tone: styles.listIconGold,
        },
      ].map((list) => (
        <Pressable
          key={list.title}
          style={styles.savedListCard}
          onPress={() => go("shop")}
        >
          <View style={[styles.savedListIcon, list.tone]}>
            <Text style={styles.savedListGlyph}>{list.icon}</Text>
          </View>
          <View style={styles.savedListCopy}>
            <Text style={styles.savedListTitle}>{list.title}</Text>
            <Text style={styles.savedListSubtitle}>{list.subtitle}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
    </ScrollView>
  );

  const CreditScreen = () => (
    <ScrollView
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenEyebrow}>GOSHOP FLEX</Text>
      <Text style={styles.screenTitle}>Plan for what’s next.</Text>
      <Text style={styles.screenSubtitle}>
        Any Pay Month End facility will be shown here when it is available to
        your household.
      </Text>
      <View style={styles.creditCard}>
        <View style={styles.creditCardTop}>
          <Text style={styles.creditLabel}>FLEX STATUS</Text>
          <View style={styles.previewBadge}>
            <Text style={styles.previewBadgeText}>PREVIEW</Text>
          </View>
        </View>
        <Text style={styles.creditValue}>
          Eligibility review{"\n"}not active yet
        </Text>
        <Text style={styles.creditCopy}>
          Your plan can set a potential maximum; a separate affordability
          assessment would determine any actual limit.
        </Text>
        <View style={styles.creditDivider} />
        <View style={styles.creditFeatureRow}>
          <Text style={styles.creditFeatureGlyph}>✓</Text>
          <Text style={styles.creditFeatureText}>
            Clear repayment dates and amounts
          </Text>
        </View>
        <View style={styles.creditFeatureRow}>
          <Text style={styles.creditFeatureGlyph}>✓</Text>
          <Text style={styles.creditFeatureText}>
            You choose before any order proceeds
          </Text>
        </View>
        <Pressable style={styles.creditLearnButton} onPress={() => go("more")}>
          <Text style={styles.creditLearnText}>See how Flex is planned →</Text>
        </Pressable>
      </View>
      <View style={styles.infoCard}>
        <View style={styles.infoIcon}>
          <Text style={styles.infoIconText}>i</Text>
        </View>
        <View style={styles.infoTextWrap}>
          <Text style={styles.infoTitle}>
            No borrowing is active in this preview
          </Text>
          <Text style={styles.infoCopy}>
            GoShop has not connected a credit provider or enabled eligibility
            checks. No credit limit is being offered here.
          </Text>
        </View>
      </View>
      <SectionTitle title="Payment choices" />
      {[
        {
          title: "GoShop Pay now",
          copy: "Pay for your order at checkout.",
          glyph: "↗",
        },
        {
          title: "GoShop Flex / Pay Month End",
          copy: "For households approved by a future credit partner.",
          glyph: "◷",
        },
        {
          title: "GoShop Group buying",
          copy: "Coordinate an eligible shared purchase.",
          glyph: "◎",
        },
      ].map((item) => (
        <View key={item.title} style={styles.paymentChoice}>
          <View style={styles.paymentIcon}>
            <Text style={styles.paymentGlyph}>{item.glyph}</Text>
          </View>
          <View style={styles.paymentCopy}>
            <Text style={styles.paymentTitle}>{item.title}</Text>
            <Text style={styles.paymentDetail}>{item.copy}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const MoreScreen = () => (
    <ScrollView
      contentContainerStyle={styles.pageContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenEyebrow}>YOUR SPACE</Text>
      <Text style={styles.screenTitle}>More for your home</Text>
      <Text style={styles.screenSubtitle}>
        Household details, preferences, and app settings.
      </Text>
      <View style={styles.profileCard}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarText}>A</Text>
        </View>
        <View style={styles.profileCopy}>
          <Text style={styles.profileName}>Adaeze Adeyemi</Text>
          <Text style={styles.profileDetail}>Household owner · Abuja</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </View>
      <SectionTitle title="Household" />
      {[
        {
          title: "Members & profiles",
          detail: "Invite family and manage access",
          glyph: "♧",
        },
        {
          title: "Household preferences",
          detail: "Diet, brands, budget, and routines",
          glyph: "✳",
        },
        {
          title: "Addresses",
          detail: "Home and delivery locations",
          glyph: "⌖",
        },
      ].map((item) => (
        <Pressable
          key={item.title}
          style={styles.moreRow}
          onPress={() => setMoreDetail(item.title)}
        >
          <View style={styles.moreIcon}>
            <Text style={styles.moreGlyph}>{item.glyph}</Text>
          </View>
          <View style={styles.moreCopy}>
            <Text style={styles.moreTitle}>{item.title}</Text>
            <Text style={styles.moreDetail}>{item.detail}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
      <SectionTitle title="Payments & updates" />
      {[
        {
          title: "Wallet & payment history",
          detail: "View payment methods and transactions",
          glyph: "₦",
        },
        {
          title: "Notifications",
          detail: "Order updates, reminders, and alerts",
          glyph: "♧",
        },
      ].map((item) => (
        <Pressable
          key={item.title}
          style={styles.moreRow}
          onPress={() => setMoreDetail(item.title)}
        >
          <View style={styles.moreIcon}>
            <Text style={styles.moreGlyph}>{item.glyph}</Text>
          </View>
          <View style={styles.moreCopy}>
            <Text style={styles.moreTitle}>{item.title}</Text>
            <Text style={styles.moreDetail}>{item.detail}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
      <Text style={styles.appVersion}>GOSHOP MOBILE · PRODUCT PREVIEW</Text>
    </ScrollView>
  );

  const MoreDetailScreen = () => {
    const detail = moreDetail ?? "Household preferences";
    const togglePreference = (value: string) =>
      setPreferences((current) =>
        current.includes(value)
          ? current.filter((item) => item !== value)
          : [...current, value],
      );
    return (
      <ScrollView
        contentContainerStyle={styles.pageContent}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => setMoreDetail(null)}
          style={styles.detailBack}
        >
          <Text style={styles.detailBackText}>← More</Text>
        </Pressable>
        <Text style={styles.screenEyebrow}>HOUSEHOLD SETTINGS</Text>
        <Text style={styles.screenTitle}>{detail}</Text>
        {detail === "Members & profiles" ? (
          <>
            <Text style={styles.screenSubtitle}>
              Shared household access and shopping preferences.
            </Text>
            {[
              "Adaeze · Household owner",
              "Kelechi · Member",
              "Mimi · Member",
            ].map((member, index) => (
              <View key={member} style={styles.memberDetailRow}>
                <View
                  style={[
                    styles.profileAvatar,
                    index === 1 && styles.memberFaceTwo,
                    index === 2 && styles.memberFaceThree,
                  ]}
                >
                  <Text style={styles.profileAvatarText}>{member[0]}</Text>
                </View>
                <Text style={styles.moreTitle}>{member}</Text>
                <Text style={styles.memberRole}>
                  {index === 0 ? "OWNER" : "MEMBER"}
                </Text>
              </View>
            ))}
            <Pressable style={styles.secondaryAction}>
              <Text style={styles.secondaryActionText}>
                ＋ Invite household member
              </Text>
            </Pressable>
          </>
        ) : null}
        {detail === "Household preferences" ? (
          <>
            <Text style={styles.screenSubtitle}>
              Help MarketMate make suggestions that suit your home.
            </Text>
            <Text style={styles.preferenceHeading}>
              Food and shopping preferences
            </Text>
            {[
              "No pork",
              "Vegetarian meals",
              "Low sugar",
              "Prefer local brands",
              "Plan within a budget",
            ].map((preference) => {
              const selected = preferences.includes(preference);
              return (
                <Pressable
                  key={preference}
                  onPress={() => togglePreference(preference)}
                  style={styles.preferenceRow}
                >
                  <View
                    style={[
                      styles.preferenceCheck,
                      selected && styles.preferenceCheckActive,
                    ]}
                  >
                    {selected ? (
                      <Text style={styles.preferenceCheckmark}>✓</Text>
                    ) : null}
                  </View>
                  <Text style={styles.moreTitle}>{preference}</Text>
                </Pressable>
              );
            })}
            <Text style={styles.settingsFootnote}>
              Preferences are saved in this device preview.
            </Text>
          </>
        ) : null}
        {detail === "Addresses" ? (
          <>
            <Text style={styles.screenSubtitle}>
              Choose where household orders should be delivered.
            </Text>
            <View style={styles.addressCard}>
              <View style={styles.moreIcon}>
                <Text style={styles.moreGlyph}>⌂</Text>
              </View>
              <View style={styles.moreCopy}>
                <Text style={styles.moreTitle}>Home</Text>
                <Text style={styles.moreDetail}>
                  Wuse 2, Abuja · saved address
                </Text>
              </View>
              <Text style={styles.statusPill}>DEFAULT</Text>
            </View>
            <Pressable style={styles.secondaryAction}>
              <Text style={styles.secondaryActionText}>
                ＋ Add another address
              </Text>
            </Pressable>
          </>
        ) : null}
        {detail === "Wallet & payment history" ? (
          <>
            <Text style={styles.screenSubtitle}>
              Payment activity will appear after a payment provider is
              connected.
            </Text>
            <View style={styles.emptyPayment}>
              <Text style={styles.emptyPaymentGlyph}>₦</Text>
              <Text style={styles.infoTitle}>No payment history yet</Text>
              <Text style={styles.infoCopy}>
                Your order totals and payment confirmations will be listed here.
              </Text>
            </View>
            {[
              "GoShop Pay now",
              "GoShop Flex / Pay Month End",
              "GoShop Group buying",
            ].map((method) => (
              <View key={method} style={styles.paymentChoice}>
                <View style={styles.paymentIcon}>
                  <Text style={styles.paymentGlyph}>✓</Text>
                </View>
                <View style={styles.paymentCopy}>
                  <Text style={styles.paymentTitle}>{method}</Text>
                  <Text style={styles.paymentDetail}>
                    Choose this method when reviewing an order.
                  </Text>
                </View>
              </View>
            ))}
          </>
        ) : null}
        {detail === "Notifications" ? (
          <>
            <Text style={styles.screenSubtitle}>
              Updates and reminders for your household.
            </Text>
            {[
              {
                title: "Vendor quotes are ready",
                copy: "3 shops replied to Weekend groceries · 12 min ago",
              },
              {
                title: "Household list updated",
                copy: "Kelechi added items to Home staples · Yesterday",
              },
              {
                title: "Delivery reminder",
                copy: "Your saved address is ready for the next order",
              },
            ].map((notification) => (
              <View key={notification.title} style={styles.notificationCard}>
                <View style={styles.notificationMark}>
                  <Text style={styles.moreGlyph}>•</Text>
                </View>
                <View style={styles.moreCopy}>
                  <Text style={styles.moreTitle}>{notification.title}</Text>
                  <Text style={styles.moreDetail}>{notification.copy}</Text>
                </View>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    );
  };

  const renderScreen = () => {
    if (tab === "home") return <HomeScreen />;
    if (tab === "shop") return <ShopScreen />;
    if (tab === "orders") return <OrdersScreen />;
    if (tab === "credit") return <CreditScreen />;
    if (tab === "more")
      return moreDetail ? <MoreDetailScreen /> : <MoreScreen />;
    return <HomeScreen />;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header />
      {renderScreen()}
      <BottomNav />
      {aiOpen ? (
        <View style={styles.aiSheetBackdrop}>
          <View style={styles.aiSheet}>
            <View style={styles.aiSheetTop}>
              <View style={styles.aiSheetBrand}>
                <View style={styles.aiSheetGlyph}>
                  <Text style={styles.aiSheetGlyphText}>✦</Text>
                </View>
                <View>
                  <Text style={styles.aiSheetTitle}>MarketMate AI</Text>
                  <Text style={styles.aiSheetSubtitle}>
                    Your household shopping assistant
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => setAiOpen(false)}
                style={styles.aiClose}
              >
                <Text style={styles.aiCloseText}>×</Text>
              </Pressable>
            </View>
            <View style={styles.aiBubble}>
              <Text style={styles.aiBubbleText}>
                Hi Adaeze. Tell me what your household needs, or ask me to help
                plan a market list.
              </Text>
            </View>
            {aiMessage ? (
              <>
                <View style={styles.aiUserBubble}>
                  <Text style={styles.aiUserBubbleText}>{aiMessage}</Text>
                </View>
                <View style={styles.aiBubble}>
                  <Text style={styles.aiBubbleText}>
                    I can help turn that into a list for you to review. You stay
                    in control before anything is shared.
                  </Text>
                </View>
              </>
            ) : null}
            <TextInput
              value={aiMessage}
              onChangeText={setAiMessage}
              placeholder="Ask about your market list…"
              placeholderTextColor="#879089"
              style={styles.aiInput}
            />
            <Pressable
              style={styles.aiSend}
              onPress={() => {
                if (!aiMessage.trim())
                  setAiMessage("Help me plan this week’s groceries");
              }}
            >
              <Text style={styles.aiSendText}>Use a sample prompt →</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {basketOpen ? (
        <View style={styles.aiSheetBackdrop}>
          <View style={styles.basketSheet}>
            <View style={styles.aiSheetTop}>
              <View>
                <Text style={styles.aiSheetTitle}>Your basket</Text>
                <Text style={styles.aiSheetSubtitle}>
                  {cartCount} items · review before checkout
                </Text>
              </View>
              <Pressable
                onPress={() => setBasketOpen(false)}
                style={styles.aiClose}
              >
                <Text style={styles.aiCloseText}>×</Text>
              </Pressable>
            </View>
            <ScrollView
              style={styles.basketItems}
              showsVerticalScrollIndicator={false}
            >
              {cartCount === 0 ? (
                <Text style={styles.emptyBasketText}>
                  Your basket is empty. Add a few groceries from Shop to get
                  started.
                </Text>
              ) : (
                products
                  .filter((product) => (cart[product.id] ?? 0) > 0)
                  .map((product) => (
                    <View key={product.id} style={styles.basketRow}>
                      <View
                        style={[
                          styles.basketThumb,
                          { backgroundColor: product.tint },
                        ]}
                      >
                        <Text style={styles.basketEmoji}>{product.icon}</Text>
                      </View>
                      <View style={styles.basketProductCopy}>
                        <Text style={styles.paymentTitle}>{product.name}</Text>
                        <Text style={styles.paymentDetail}>
                          {formatMoney(product.price)} · local vendor price
                          preview
                        </Text>
                      </View>
                      <View style={styles.quantityControl}>
                        <Pressable
                          onPress={() => addToCart(product.id, -1)}
                          style={styles.quantityButton}
                        >
                          <Text style={styles.quantityButtonText}>−</Text>
                        </Pressable>
                        <Text style={styles.quantityValue}>
                          {cart[product.id]}
                        </Text>
                        <Pressable
                          onPress={() => addToCart(product.id, 1)}
                          style={styles.quantityButton}
                        >
                          <Text style={styles.quantityButtonText}>＋</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))
              )}
            </ScrollView>
            <View style={styles.basketTotals}>
              <Text style={styles.cartSummaryLabel}>Basket estimate</Text>
              <Text style={styles.basketTotal}>{formatMoney(cartTotal)}</Text>
              <Text style={styles.paymentDetail}>
                Vendor availability and delivery cost are confirmed in a quote.
              </Text>
            </View>
            <Text style={styles.preferenceHeading}>Choose a payment path</Text>
            {[
              "GoShop Pay now",
              "GoShop Flex / Pay Month End",
              "GoShop Group buying",
            ].map((method) => {
              const selected = paymentChoice === method;
              return (
                <Pressable
                  key={method}
                  onPress={() => {
                    setPaymentChoice(method);
                    setCheckoutSaved(false);
                  }}
                  style={styles.checkoutMethod}
                >
                  <View
                    style={[
                      styles.radioOption,
                      selected && styles.radioOptionActive,
                    ]}
                  >
                    {selected ? <View style={styles.radioOptionDot} /> : null}
                  </View>
                  <Text style={styles.paymentTitle}>{method}</Text>
                </Pressable>
              );
            })}
            <Text style={styles.checkoutDisclaimer}>
              Preview only: choosing a method does not charge you or activate
              credit.
            </Text>
            {checkoutSaved ? (
              <Text style={styles.checkoutSaved}>
                Payment choice saved in this preview. No payment was made.
              </Text>
            ) : null}
            <Pressable
              disabled={cartCount === 0}
              style={[
                styles.checkoutButton,
                cartCount === 0 && styles.checkoutButtonDisabled,
              ]}
              onPress={() => setCheckoutSaved(true)}
            >
              <Text style={styles.checkoutButtonText}>
                Save payment choice →
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: {
    height: 58,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.background,
  },
  wordmark: { width: 130, height: 34 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 11 },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  headerGlyph: { color: colors.green, fontSize: 19, lineHeight: 22 },
  notificationDot: {
    position: "absolute",
    right: 8,
    top: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.gold,
    borderWidth: 1,
    borderColor: colors.surface,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.surface,
  },
  avatarText: { color: colors.surface, fontWeight: "700", fontSize: 14 },
  pageContent: {
    paddingHorizontal: 20,
    paddingTop: 17,
    paddingBottom: 30,
    gap: 15,
  },
  greeting: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  wave: { color: colors.gold, fontSize: 20 },
  subGreeting: { marginTop: -11, color: colors.muted, fontSize: 13 },
  aiCard: {
    minHeight: 126,
    borderRadius: 20,
    padding: 17,
    backgroundColor: colors.green,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    marginTop: 3,
  },
  aiOrb: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFFFFF1A",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
    borderWidth: 1,
    borderColor: "#FFFFFF30",
  },
  aiOrbText: { color: colors.gold, fontSize: 24 },
  aiCardText: { flex: 1, gap: 4 },
  aiEyebrow: {
    color: "#DBE7DA",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  aiTitle: { color: colors.surface, fontSize: 16, fontWeight: "700" },
  aiCopy: { color: "#D5E1D8", fontSize: 11 },
  aiArrow: { color: colors.gold, fontSize: 23, marginLeft: 7 },
  sectionTitleRow: {
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  textAction: { color: colors.green, fontSize: 12, fontWeight: "700" },
  quickGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: -3,
  },
  quickAction: { alignItems: "center", width: "23%", gap: 7 },
  quickIcon: {
    width: 53,
    height: 53,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { color: colors.text, fontSize: 11, fontWeight: "600" },
  glyph: {
    color: colors.green,
    fontSize: 22,
    fontWeight: "600",
    lineHeight: 26,
    textAlign: "center",
  },
  glyphActive: { color: colors.surface },
  marketBanner: {
    minHeight: 144,
    borderRadius: 19,
    padding: 18,
    backgroundColor: colors.deepGreen,
    flexDirection: "row",
    overflow: "hidden",
    alignItems: "center",
  },
  marketBannerCopy: { flex: 1, zIndex: 1 },
  bannerEyebrow: {
    color: colors.gold,
    fontSize: 8,
    letterSpacing: 1.2,
    fontWeight: "800",
  },
  bannerTitle: {
    color: colors.surface,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "700",
    marginTop: 6,
  },
  bannerLink: {
    color: "#E7D0A3",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 9,
  },
  produceArt: { fontSize: 45, marginRight: -8 },
  bannerSparkle: {
    width: 28,
    height: 28,
    borderRadius: 10,
    position: "absolute",
    right: 21,
    top: 13,
    backgroundColor: "#FFFFFF1A",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerSparkleText: { color: colors.gold },
  householdCard: {
    minHeight: 72,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    gap: 12,
  },
  memberStack: { flexDirection: "row", width: 82 },
  memberFace: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -8,
  },
  memberFaceOne: { backgroundColor: "#E6C19A" },
  memberFaceTwo: { backgroundColor: "#A6C6B0" },
  memberFaceThree: { backgroundColor: "#D6B6A6" },
  memberFaceText: { color: colors.green, fontWeight: "700", fontSize: 11 },
  householdCopy: { flex: 1, gap: 4 },
  householdName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  householdDetail: { color: colors.muted, fontSize: 10 },
  chevron: { color: "#85928A", fontSize: 25, fontWeight: "300" },
  orderCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 15,
  },
  orderTopline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderTag: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  statusPill: {
    color: colors.green,
    backgroundColor: colors.greenSoft,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    fontSize: 9,
    fontWeight: "700",
  },
  orderTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 13,
  },
  orderMeta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  orderDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginTop: 14,
    marginBottom: 11,
  },
  orderAction: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderActionText: { color: colors.green, fontSize: 12, fontWeight: "700" },
  orderActionArrow: { color: colors.green, fontSize: 17 },
  bottomNav: {
    height: 72,
    borderTopWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingHorizontal: 6,
    paddingBottom: 5,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    height: 64,
  },
  navIconWrap: {
    minWidth: 39,
    height: 31,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  navIconWrapActive: { backgroundColor: colors.green },
  navLabel: { color: "#88928B", fontSize: 9, fontWeight: "600" },
  navLabelActive: { color: colors.green, fontWeight: "800" },
  cartDot: {
    position: "absolute",
    right: 0,
    top: -2,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    borderColor: colors.surface,
    borderWidth: 1,
  },
  cartDotText: { color: colors.deepGreen, fontSize: 8, fontWeight: "800" },
  screenEyebrow: {
    color: colors.green,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  screenTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginTop: -10,
  },
  screenSubtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: -9,
  },
  shopHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: -7,
  },
  cartButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  cartButtonGlyph: { color: colors.green, fontSize: 18 },
  cartBadge: {
    position: "absolute",
    right: -4,
    top: -4,
    height: 17,
    minWidth: 17,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  cartBadgeText: { color: colors.deepGreen, fontSize: 9, fontWeight: "800" },
  searchBox: {
    height: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
  },
  searchGlyph: { color: colors.green, fontSize: 24, marginRight: 8 },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    paddingVertical: 0,
  },
  categoryRow: { gap: 8, paddingVertical: 1 },
  categoryChip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 22,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  categoryChipActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  categoryChipText: { color: colors.muted, fontSize: 10, fontWeight: "600" },
  categoryChipTextActive: { color: colors.surface },
  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  productCard: {
    width: "48.3%",
    borderRadius: 16,
    padding: 9,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  productImage: {
    height: 112,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  productEmoji: { fontSize: 42 },
  favoriteDot: {
    position: "absolute",
    right: 7,
    top: 7,
    height: 28,
    width: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFFD9",
    alignItems: "center",
    justifyContent: "center",
  },
  favoriteGlyph: { color: colors.green, fontSize: 19, lineHeight: 21 },
  productName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 9,
  },
  productDetail: { color: colors.muted, fontSize: 9, marginTop: 3 },
  productBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  productPrice: { color: colors.green, fontSize: 13, fontWeight: "800" },
  productVendor: { color: "#8A948D", fontSize: 8, marginTop: 2 },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonText: {
    color: colors.surface,
    fontSize: 19,
    fontWeight: "600",
    lineHeight: 23,
  },
  cartSummary: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: colors.deepGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cartSummaryLabel: { color: "#D8E2DA", fontSize: 10 },
  cartSummaryTotal: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 3,
  },
  cartSummaryButton: {
    backgroundColor: colors.gold,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 11,
  },
  cartSummaryButtonText: {
    color: colors.deepGreen,
    fontSize: 10,
    fontWeight: "800",
  },
  ordersSummary: {
    minHeight: 82,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 16,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  summaryValue: {
    color: colors.green,
    fontSize: 21,
    fontWeight: "700",
    marginTop: 3,
  },
  summarySeparator: { width: 1, height: 38, backgroundColor: colors.line },
  newListButton: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.greenSoft,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 11,
  },
  newListPlus: { color: colors.green, fontSize: 16, fontWeight: "700" },
  newListText: { color: colors.green, fontSize: 10, fontWeight: "700" },
  progressTrack: { flexDirection: "row", gap: 5, marginTop: 17 },
  progressStep: {
    flex: 1,
    height: 4,
    backgroundColor: colors.line,
    borderRadius: 3,
  },
  progressStepDone: { backgroundColor: colors.gold },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  progressLabel: { color: colors.muted, fontSize: 8 },
  savedListCard: {
    minHeight: 67,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    gap: 11,
  },
  savedListIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  listIconGreen: { backgroundColor: colors.greenSoft },
  listIconGold: { backgroundColor: colors.goldSoft },
  savedListGlyph: { color: colors.green, fontSize: 20 },
  savedListCopy: { flex: 1, gap: 4 },
  savedListTitle: { color: colors.text, fontWeight: "700", fontSize: 12 },
  savedListSubtitle: { color: colors.muted, fontSize: 9 },
  creditCard: {
    backgroundColor: colors.deepGreen,
    borderRadius: 21,
    padding: 19,
    marginTop: 2,
  },
  creditCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  creditLabel: {
    color: "#D8E2DA",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  previewBadge: {
    backgroundColor: "#FFFFFF1B",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  previewBadgeText: {
    color: colors.gold,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  creditValue: {
    color: colors.surface,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "700",
    marginTop: 21,
  },
  creditCopy: { color: "#D1DDD4", fontSize: 11, lineHeight: 17, marginTop: 8 },
  creditDivider: {
    height: 1,
    backgroundColor: "#FFFFFF26",
    marginVertical: 15,
  },
  creditFeatureRow: {
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    marginBottom: 9,
  },
  creditFeatureGlyph: { color: colors.gold, fontSize: 14, fontWeight: "800" },
  creditFeatureText: { color: colors.surface, fontSize: 11 },
  creditLearnButton: {
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  creditLearnText: { color: colors.deepGreen, fontSize: 11, fontWeight: "800" },
  infoCard: {
    padding: 13,
    borderRadius: 15,
    backgroundColor: colors.goldSoft,
    flexDirection: "row",
    gap: 11,
  },
  infoIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFFB3",
    alignItems: "center",
    justifyContent: "center",
  },
  infoIconText: { color: colors.green, fontWeight: "800", fontSize: 13 },
  infoTextWrap: { flex: 1, gap: 4 },
  infoTitle: { color: colors.text, fontWeight: "700", fontSize: 11 },
  infoCopy: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  paymentChoice: {
    minHeight: 68,
    borderRadius: 15,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 11,
  },
  paymentIcon: {
    width: 37,
    height: 37,
    borderRadius: 13,
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentGlyph: { color: colors.green, fontSize: 17, fontWeight: "700" },
  paymentCopy: { flex: 1, gap: 4 },
  paymentTitle: { color: colors.text, fontWeight: "700", fontSize: 11 },
  paymentDetail: { color: colors.muted, fontSize: 9 },
  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 17,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  profileAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  profileAvatarText: { color: colors.surface, fontSize: 18, fontWeight: "700" },
  profileCopy: { flex: 1, gap: 4 },
  profileName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  profileDetail: { color: colors.muted, fontSize: 10 },
  moreRow: {
    minHeight: 65,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 11,
    gap: 11,
  },
  moreIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  moreGlyph: { color: colors.green, fontSize: 18, fontWeight: "700" },
  moreCopy: { flex: 1, gap: 4 },
  moreTitle: { color: colors.text, fontSize: 11, fontWeight: "700" },
  moreDetail: { color: colors.muted, fontSize: 9 },
  detailBack: { alignSelf: "flex-start", paddingVertical: 3 },
  detailBackText: { color: colors.green, fontSize: 11, fontWeight: "700" },
  memberDetailRow: {
    minHeight: 66,
    borderBottomWidth: 1,
    borderColor: colors.line,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  memberRole: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  secondaryAction: {
    minHeight: 46,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.greenLine,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  secondaryActionText: { color: colors.green, fontSize: 11, fontWeight: "800" },
  preferenceHeading: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
  },
  preferenceRow: {
    minHeight: 53,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  preferenceCheck: {
    height: 20,
    width: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#AAB4AB",
    alignItems: "center",
    justifyContent: "center",
  },
  preferenceCheckActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  preferenceCheckmark: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: "800",
  },
  settingsFootnote: { color: colors.muted, fontSize: 9, marginTop: 9 },
  addressCard: {
    minHeight: 74,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 11,
    marginTop: 6,
  },
  emptyPayment: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    padding: 23,
    gap: 7,
  },
  emptyPaymentGlyph: {
    height: 42,
    width: 42,
    borderRadius: 15,
    overflow: "hidden",
    backgroundColor: colors.greenSoft,
    color: colors.green,
    fontSize: 21,
    textAlign: "center",
    textAlignVertical: "center",
    fontWeight: "800",
  },
  notificationCard: {
    minHeight: 74,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  notificationMark: {
    width: 37,
    height: 37,
    borderRadius: 13,
    backgroundColor: colors.goldSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOption: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "#AAB4AB",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOptionActive: { borderColor: colors.green },
  radioOptionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green,
  },
  appVersion: {
    color: "#98A098",
    textAlign: "center",
    fontSize: 8,
    letterSpacing: 1.1,
    marginTop: 5,
    marginBottom: 8,
  },
  aiSheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#0B1D18A6",
    justifyContent: "flex-end",
    zIndex: 10,
  },
  aiSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    paddingBottom: 28,
    gap: 15,
    minHeight: 365,
  },
  aiSheetTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  aiSheetBrand: { flexDirection: "row", alignItems: "center", gap: 10 },
  aiSheetGlyph: {
    height: 39,
    width: 39,
    borderRadius: 13,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  aiSheetGlyphText: { color: colors.gold, fontSize: 23 },
  aiSheetTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  aiSheetSubtitle: { color: colors.muted, fontSize: 9, marginTop: 3 },
  aiClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  aiCloseText: { color: colors.muted, fontSize: 21, lineHeight: 24 },
  aiBubble: {
    alignSelf: "flex-start",
    maxWidth: "88%",
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  aiBubbleText: { color: colors.text, fontSize: 11, lineHeight: 17 },
  aiUserBubble: {
    alignSelf: "flex-end",
    maxWidth: "85%",
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.green,
  },
  aiUserBubbleText: { color: colors.surface, fontSize: 11, lineHeight: 17 },
  aiInput: {
    minHeight: 45,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 13,
    backgroundColor: colors.surface,
    paddingHorizontal: 13,
    color: colors.text,
    fontSize: 11,
  },
  aiSend: { alignSelf: "flex-start", paddingVertical: 8 },
  aiSendText: { color: colors.green, fontSize: 10, fontWeight: "800" },
  basketSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 19,
    paddingBottom: 25,
    gap: 10,
    maxHeight: "92%",
  },
  basketItems: { maxHeight: 180, flexGrow: 0 },
  basketRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: colors.line,
    gap: 9,
  },
  basketThumb: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  basketEmoji: { fontSize: 21 },
  basketProductCopy: { flex: 1, gap: 4 },
  quantityControl: { flexDirection: "row", alignItems: "center", gap: 8 },
  quantityButton: {
    width: 27,
    height: 27,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.greenSoft,
  },
  quantityButtonText: { color: colors.green, fontSize: 15, fontWeight: "700" },
  quantityValue: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
    minWidth: 12,
    textAlign: "center",
  },
  basketTotals: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 13,
    padding: 11,
    gap: 4,
  },
  basketTotal: { color: colors.green, fontSize: 19, fontWeight: "800" },
  checkoutMethod: {
    minHeight: 35,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  checkoutDisclaimer: { color: colors.muted, fontSize: 8, lineHeight: 12 },
  checkoutSaved: {
    color: colors.green,
    fontSize: 9,
    fontWeight: "700",
    lineHeight: 13,
  },
  checkoutButton: {
    minHeight: 44,
    borderRadius: 13,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkoutButtonDisabled: { opacity: 0.45 },
  checkoutButtonText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: "800",
  },
  emptyBasketText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    paddingVertical: 18,
    textAlign: "center",
  },
});
