import React, { useState, useEffect, JSX } from "react";
import {
  View, //container
  Text,  //yazı
  TextInput, //kullanıcının yazı gırmesını saglar
  StyleSheet, //css benzerı stıl verme 
  FlatList, //listeleri oerformanslı gosterır
  TouchableOpacity, //dokulunabılır buton ya da alan gorevınde
  //Alert,  //uyarı mesajı
  KeyboardAvoidingView, //klavye acıldıgında ıcerıkler kaymasın dıye
  Platform,
  Pressable, //kod hangı platformda calısıo(ıos androıd gıbı) onu anlamak ıcın
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";  //uygulama kapatılıp acıldıgında verıler kaybolasın dıye kullanılır
import { Ionicons } from "@expo/vector-icons"; //ıkon kutup
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';  //tarıh secme ısı
import { TouchableWithoutFeedback } from 'react-native'; //dropdown dısına basılınca kapansın dıye


// görev tipi
interface Task {
  id: string;  
  title: string;  //gorev baslıgı
  description?: string;  //acıklaması
  completed: boolean;  //tamamlanma durumu
  createdAt: string;  //gorev eklenme/olusturulma tarıhı
  startDate?: string; //goreve baslama tarıhı
  dueDate?: string;  //gorev bıtıs tarıhı (deadline)
  completedAt?: string; //tamamlanma tarıhı
}

export default function App(): JSX.Element {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<string>("");
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [openedTaskId, setOpenedTaskId] = useState<string | null>(null);
  const [selectDate, setSelectDate] = useState<Date | null>(null);
  const [filterStartDate, setFilterStartDate] = useState<Date | null>(null);
  const [filterEndDate, setFilterEndDate] = useState<Date | null>(null);
  const [filterType, setFilterType] = useState<"ALL" | "TODAY" | "MONTH" | "RANGE">("ALL");
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const[statusFilter, setStatusFilter] =useState<"ALL" | "LAST_10" | "COMPLETED" | "NOT_COMP">("ALL");
  const[showTaskFilterMenu, setShowTaskFilterMenu] = useState(false);
  const [startDate, setStartDate] = useState <string>("");
  const[selectStartDate, setSelectStartDate]= useState<Date | null>(null);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState<"error" | "warning" | "info">("info");
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);

  //alert
  const showAlert = (message: string, type: "error" | "warning" | "info" = "info") => {
  setAlertMessage(message);
  setAlertType(type);
  setAlertVisible(true);
};

  //tarıhe gore fıltreleme
const filterTasksByDate = (list: Task[]) => {
  return list.filter((task) => {
    if (!task.dueDate) return false;
    const due = new Date(task.dueDate);
    if (isNaN(due.getTime())) return false;

    //if (!filterStartDate || !filterEndDate) return true;

    const now = new Date();



    switch (filterType) {
      case "TODAY":
        return (
          due.getFullYear() === now.getFullYear() &&
          due.getMonth() === now.getMonth() &&
          due.getDate() === now.getDate()
        );

      case "MONTH":
        return due.getFullYear() === now.getFullYear() && due.getMonth() === now.getMonth();

      case "RANGE":
        if (!filterStartDate || !filterEndDate) return tasks; 
            const start = new Date(filterStartDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(filterEndDate);
  end.setHours(23, 59, 59, 999);
        return due >= start && due <= end;

      case "ALL":
      default:
        return true;
    }
  });
};

//baslangıc tarıhı sec
  const openFilterStartPicker = () => {
    DateTimePickerAndroid.open({
      value: filterStartDate || new Date(),
      mode: "date",
      is24Hour: true,
      onChange: (_, selectedStartDate) => {
        if (!selectedStartDate) return;
        setFilterStartDate(selectedStartDate);
        if (filterEndDate && filterEndDate < selectedStartDate) {
          setFilterEndDate(null);
        }
      },
    });
  };

  //bitiş tarihi seç
const openFilterEndPicker = (startDate?: Date) => {
  if (!startDate) {
    showAlert("Önce başlangıç tarihini seçin", "warning");
    return;
  }
  DateTimePickerAndroid.open({
    value: startDate,
    mode: "date",
    is24Hour: true,
    onChange: (_, selectedEndDate) => {
      if (!selectedEndDate) return;
      if (selectedEndDate < startDate) {
        showAlert("Bitiş tarihi başlangıçtan küçük olamaz", "warning");
        return;
      }
      setFilterEndDate(selectedEndDate);

      setFilterType("RANGE"); // filtre otomatik uygulansın
      setShowFilterMenu(false);
    },
  });
};

  //başlangıc tarıhı ekleme 
const openStartDatePicker = () => {
  DateTimePickerAndroid.open({
    value: selectStartDate || new Date(),
    mode: "date",
    is24Hour: true,
    onChange: (event, selectedDate) => {
      if (event.type !== "set" || !selectedDate) return;

      DateTimePickerAndroid.open({
        value: selectedDate,
        mode: "time",
        is24Hour: true,
        onChange: (event2, selectedTime) => {
          if (event2.type !== "set" || !selectedTime) return;

          const finalDate = new Date(selectedDate);
          finalDate.setHours(selectedTime.getHours());
          finalDate.setMinutes(selectedTime.getMinutes());

          setSelectStartDate(finalDate);
          setStartDate(finalDate.toISOString());
        },
      });
    },
  });
};

  //bıtıs tarıhı secme 
  const openDatePicker = () => {
    DateTimePickerAndroid.open({
      value: selectDate || new Date(),
      mode: "date",
      is24Hour: true,
      onChange: (event, selectedDate) => {
        if (event.type !== "set" || !selectedDate) return;
        DateTimePickerAndroid.open({
          value: selectedDate,
          mode: "time",
          is24Hour: true,
          onChange: (event2, selectedTime) => {
            if (event2.type !== "set" || !selectedTime) return;
            const finalDate = new Date(selectedDate);
            finalDate.setHours(selectedTime.getHours());
            finalDate.setMinutes(selectedTime.getMinutes());
            setSelectDate(finalDate);
            setDueDate(finalDate.toISOString());
          },
        });
      },
    });
  };


  //duruma gore filtreleme
const filterTasksByType = (list: Task[]) => {
  switch (statusFilter) {
    case "LAST_10":
      return [...list]
      .filter(t => !t.completed)
        .sort((a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
        )
        .slice(0, 10);

    case "COMPLETED":
      return list.filter(t => t.completed);
case "NOT_COMP":
  return list.filter(t => !t.completed)
    case "ALL":
    default:
      return list;
  }
};

  //filtreleme
  const getFilterLabel = () => {
    switch (filterType) {
      case "TODAY":
        return "Bugün";
      case "MONTH":
        return "Bu Ay";
      case "RANGE":
        return "Tarih Seç";
      case "ALL":
      default:
        return "Hepsi";
    }
  };

  useEffect(() => {
    const loadTasks = async () => {
      const stored = await AsyncStorage.getItem("tasks");
      if (stored) setTasks(JSON.parse(stored));
    };
    loadTasks();
  }, []);


  //save
  const saveTasks = async (newTasks: Task[]) => {
    await AsyncStorage.setItem("tasks", JSON.stringify(newTasks));
  };

//tarih formatı
  const formatDateTime = (isoString?: string) => {
    if (!isoString) return "Belirtilmedi";
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  };

  const formatDateOnly = (date: Date) => date.toLocaleDateString("tr-TR");

  //gorev sort etme
  const sortTasks = (list: Task[]) => {
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sortAsc ? diff : -diff;
    });
  };

//gorev tarıhı yaklasmıs
  const isDueSoon = (dueDate?: string) => {
    if (!dueDate) return false;
    const now = new Date();
    const due = new Date(dueDate);
    if (isNaN(due.getTime())) return false;
    due.setHours(24, 60, 60, 1000);
    const diff = due.getTime() - now.getTime();
    return diff > 0 && diff <= 24 * 60 * 60 * 1000;
  };

  //gorev tarıhı son gun
  const isLastDay = (dueDate?: string) => {
    if (!dueDate) return false;
    const now = new Date();
    const due = new Date(dueDate);
    if (isNaN(due.getTime())) return false;
    return (
      now.getFullYear() === due.getFullYear() &&
      now.getMonth() === due.getMonth() &&
      now.getDate() === due.getDate()
    );
  };

  //gorev suresi gecti
  const isOverdue = (dueDate?: string) => {
  if (!dueDate) return false;

  const now = new Date();
  const due = new Date(dueDate);

  if (isNaN(due.getTime())) return false;

  // gün bazlı karşılaştır
  now.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);

  return due < now;
};

//gorev suresı yaklaşmıs ya da bıtmısse
const handleDuePress = (task: Task) => {
  if (!task.dueDate) return;

  const now = new Date();
  const due = new Date(task.dueDate);

  now.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);

  if (due < now) {
    showAlert(`"${task.title}" görevinin süresi geçti!`, "error");
    return;
  }

  if (due.getTime() === now.getTime()) {
    showAlert(`Bugün "${task.title}" görevinin son günü!`, "warning");
    return;
  }
};
 
  //ekle guncelle
  const addOrUpdateTask = () => {
    if (!title || title.trim() === "") {
      showAlert("Lütfen bir görev başlığı girin.", "warning");
      return;
    }
    if (dueDate) {
      const now = new Date();
      const due = new Date(dueDate);
      if (isNaN(due.getTime())) {
        showAlert("Lütfen geçerli bir tarih giriniz." ,"warning");
        return;
      }
      if (due.setHours(0, 0, 0, 0) < now.setHours(0, 0, 0, 0)) {
        showAlert("Bitiş tarihi geçmiş olamaz.", "warning");
        return;
      }
    }
if (startDate && dueDate) {
  const start = new Date(startDate);
  const due = new Date(dueDate);

  if (start > due) {
    showAlert("Başlangıç tarihi bitiş tarihinden büyük olamaz" ,"error");
    return;
  }
}

    let updatedTasks: Task[];

    if (editingId) {
      updatedTasks = tasks.map((t) =>
        t.id === editingId ? { ...t, title, description, dueDate } : t
      );
      setEditingId(null);
    } else {
      const newTask: Task = {
        id: Date.now().toString(),
        title,
        description,
        completed: false,
        createdAt: new Date().toISOString(),
        startDate,
        dueDate,
      };
      updatedTasks = [newTask, ...tasks];
    }

    setTasks(updatedTasks);
    saveTasks(updatedTasks);
    setTitle("");
    setDescription("");
    setDueDate("");
    setSelectDate(null);
    setSelectStartDate(null);
    setStartDate("");
  };

  //tamamlanmış gorev
  const toggleComplete = (id: string) => {
    const updated = tasks.map((t) => {
      if (t.id === id) {
        const isNowCompleted = !t.completed;
        return {
          ...t,
          completed: isNowCompleted,
          completedAt: isNowCompleted ? formatDateTime(new Date().toISOString()) : undefined,
        };
      }
      return t;
    });
    setTasks(updated);
    saveTasks(updated);
  };

  //düzenle
  const startEdit = (item: Task) => {
    setTitle(item.title);
    setDescription(item.description || "");
    setDueDate(item.dueDate || "");
    setSelectDate(item.dueDate ? new Date(item.dueDate) : null);
    setEditingId(item.id);
  };

  //sil
const deleteTask = (id: string) => {
  setTaskToDelete(id);
  setConfirmVisible(true);
};

//delete ıslemını onayla
const confirmDelete = () => {
  if (!taskToDelete) return;

  const updated = tasks.filter((t) => t.id !== taskToDelete);
  setTasks(updated);
  saveTasks(updated);

  setTaskToDelete(null);
  setConfirmVisible(false);
};

  //gorev render
  const renderItem = ({ item }: { item: Task }) => {
    const isOpen = openedTaskId === item.id;
    return (
      <View style={styles.taskContainer} >
       
        <View style={styles.taskHeader}>
          <TouchableOpacity onPress={() => toggleComplete(item.id)}>
            <Ionicons
              name={item.completed ? "checkbox" : "square-outline"}
              size={26}
              color={item.completed ? "#34C759" : "#C7C7CC"}
            />
          </TouchableOpacity>
<TouchableWithoutFeedback onPress={() => { setShowFilterMenu(false); setShowTaskFilterMenu(false); }}>
          <View style={{ marginLeft: 10, flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>

              <Text style={[styles.taskTitle, item.completed && styles.completedText]}>
                {item.title}
              </Text>
                  {/* Başlangıç tarihi */}
    {item.startDate && (
      <Text style={styles.taskStartDate}>
        {formatDateTime(item.startDate)}
      </Text>
    )}

              {!item.completed && item.dueDate && (
  isOverdue(item.dueDate) ? (
    
    <TouchableOpacity onPress={() => handleDuePress(item)}>
      <Ionicons
        name="alert-circle"
        size={18}
        color="red"
        style={{ marginLeft: 6 }}
      />
    </TouchableOpacity>
  ) : isLastDay(item.dueDate) ? (
  
    <TouchableOpacity onPress={() => handleDuePress(item)}>
      <Ionicons
        name="alert-circle"
        size={18}
        color="orange"
        style={{ marginLeft: 6 }}
      />
    </TouchableOpacity>
  ) : isDueSoon(item.dueDate) ? (
    
    <TouchableOpacity onPress={() => handleDuePress(item)}>
      <Ionicons
        name="time-outline"
        size={18}
        color="orange"
        style={{ marginLeft: 6 }}
      />
    </TouchableOpacity>
  ) : null
)}
            </View>
          </View>
</TouchableWithoutFeedback>

          <TouchableOpacity onPress={() => setOpenedTaskId(isOpen ? null : item.id)}>
            <Ionicons
              name={isOpen ? "chevron-up" : "information-circle-outline"}
              size={24}
              color="#007AFF"
            />
          </TouchableOpacity>
        </View>

        {isOpen && (
          <View style={styles.detailsPanel}>
            <Text style={styles.detailText}>
              <Text style={styles.bold}>Eklenme:</Text> {formatDateTime(item.createdAt)}
            </Text>

            {item.description && (
              <Text style={styles.detailText}>
                <Text style={styles.bold}>Açıklama:</Text> {item.description}
              </Text>
            )}
                       {item.startDate && (
  <Text style={styles.detailText}>
    <Text style={styles.bold}>Başlangıç Tarihi:</Text> {formatDateTime(item.startDate)}
  </Text>
)}

            <Text style={styles.detailText}>
              <Text style={styles.bold}>Bitiş Tarihi:</Text> {formatDateTime(item.dueDate)}
            </Text>
 

            {item.completedAt && (
              <Text style={styles.detailText}>
                <Text style={[styles.bold, { color: "#34C759" }]}>Tamamlandı:</Text> {item.completedAt}
              </Text>
            )}
          </View>
          
        )}

        <View style={styles.taskButtons}>
          <TouchableOpacity
            style={[styles.miniButton, { backgroundColor: "#5856D6" }]}
            onPress={() => startEdit(item)}
          >
            <Text style={styles.buttonText}>Düzenle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.miniButton, { backgroundColor: "#FF3B30" }]}
            onPress={() => deleteTask(item.id)}
          >
            <Text style={styles.buttonText}>Sil</Text>
          </TouchableOpacity>
        </View>
      </View>
      
    );
  };

 return (
  <View style={{ flex: 1 }}>
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
     {(showFilterMenu || showTaskFilterMenu) && (
  <TouchableWithoutFeedback
    onPress={() => {
      setShowFilterMenu(false);
      setShowTaskFilterMenu(false);
    }}
  >
    <View style={styles.overlay} />
  </TouchableWithoutFeedback>
)}
       
      <Text style={styles.header}>
        <Ionicons name="notifications-outline" size={24} color="#333" style={styles.header} /> 
        Görev Hatırlatıcı</Text>

      {/* Görev Girişi */}
      <View style={styles.inputSection}>
        <TextInput
          style={styles.input}
          placeholder="Görev başlığı"
          value={title}
          onChangeText={setTitle}
          
        />
        <TextInput
          style={styles.input}
          placeholder="Açıklama"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <TouchableOpacity
          style={[
            styles.input,
            { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
          ]}
          onPress={openStartDatePicker}
        >
          <Text style={{ fontSize: 16, color: selectStartDate || startDate ? "#000" : "#8E8E93" }}>
            {selectStartDate || startDate
              ? formatDateTime(selectStartDate ? selectStartDate.toISOString() : startDate)
              : "Görev Başlangıç Tarihi"}
          </Text>
          <Ionicons name="calendar-outline" size={20} color="#8E8E93" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.input,
            { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
          ]}
          onPress={openDatePicker}
        >
          <Text style={{ fontSize: 16, color: selectDate || dueDate ? "#000" : "#8E8E93" }}>
            {selectDate || dueDate
              ? formatDateTime(selectDate ? selectDate.toISOString() : dueDate)
              : "Görev Bitiş Tarihi"}
          </Text>
          <Ionicons name="calendar-outline" size={20} color="#8E8E93" />
        </TouchableOpacity>

        <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 10 }}>
          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: editingId ? "#FF9500" : "#34C759", marginRight: editingId ? 10 : 0 },
            ]}
            onPress={addOrUpdateTask}
          >
            <Text style={styles.buttonText}>{editingId ? "Güncelle" : "Ekle"}</Text>
          </TouchableOpacity>

          {editingId && (
            <TouchableOpacity
              style={[styles.button, { backgroundColor: "#8E8E93" }]}
              onPress={() => {
                setEditingId(null);
                setTitle("");
                setDescription("");
                setDueDate("");
                setSelectDate(null);
              }}
            >
              <Text style={styles.buttonText}>Vazgeç</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Görev Listesi Başlığı ve Filtre */}
      <View style={styles.listHeaderContainer}>
        <View style={styles.listHeaderRow}>
          <Text style={styles.subHeader}>Görevler</Text>
        </View>

        <View style={{ alignItems: "flex-end", marginBottom: 10 }}>
          <View style={styles.filterRow}>
            {/* Task Status Dropdown */}
            <View style={styles.dropdownWrapper}>
              <TouchableOpacity
                style={styles.filterButton}
               onPress={() => {
  setShowTaskFilterMenu(!showTaskFilterMenu);
  setShowFilterMenu(false); 
}}
              >
                <Text style={styles.filterText}>
                  {statusFilter === "ALL"
                    ? "Tüm Görevler"
                    : statusFilter === "LAST_10"
                    ? "Son 10 Görev"
                      : statusFilter === "COMPLETED"
                      ? "Tamamlanan Görevler"
                      : "Tamamlanmamış Görevler"}
                </Text>
                <Ionicons name="chevron-down" size={16} color="#8E8E93" />
              </TouchableOpacity>

              {showTaskFilterMenu && (
                <View style={styles.dropdown}>
                  <TouchableOpacity onPress={() => { setStatusFilter("ALL"); setShowTaskFilterMenu(false); }}>
                    <Text style={styles.dropdownItem}>Hepsi</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => { setStatusFilter("LAST_10"); setShowTaskFilterMenu(false); }}>
                    <Text style={styles.dropdownItem}>Son 10 Görev</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => { setStatusFilter("COMPLETED"); setShowTaskFilterMenu(false); }}>
                    <Text style={styles.dropdownItem}>Tamamlanan Görevler</Text>
                  </TouchableOpacity>

                   <TouchableOpacity onPress={() => { setStatusFilter("NOT_COMP"); setShowTaskFilterMenu(false); }}>
                    <Text style={styles.dropdownItem}>Tamamlanmayan Görevler</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Tarih Dropdown */}
            <View style={styles.dropdownWrapper}>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => {
              setShowFilterMenu(!showFilterMenu);
              setShowTaskFilterMenu(false);
                    }}
              >
                <Text style={styles.filterText}>{getFilterLabel()}</Text>
                <Ionicons name="chevron-down" size={16} color="#8E8E93" />
              </TouchableOpacity>

              {showFilterMenu && (
                <View style={styles.dropdown}>
                      {/* Hepsi */}
                      
                  <TouchableOpacity onPress={() => { setFilterType("ALL"); setShowFilterMenu(false); }}>
                    <Text style={styles.dropdownItem}>Hepsi</Text>
                  </TouchableOpacity>
                  {/* Hazır filtreler */}
                  <TouchableOpacity onPress={() => { setFilterType("TODAY"); setShowFilterMenu(false); }}>
                    <Text style={styles.dropdownItem}>Bugün</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => { setFilterType("MONTH"); setShowFilterMenu(false); }}>
                    <Text style={styles.dropdownItem}>Bu Ay</Text>
                  </TouchableOpacity>

                  {/* Tarih Aralığı */}
                  <View style={styles.rangeContainer}>
                    <TouchableOpacity
                      style={styles.rangeInput}
                      onPress={() => openFilterStartPicker()}
                    >
                      <Text style={styles.rangeText}>
                        {formatDateOnly(filterStartDate || new Date())}
                      </Text>
                      <Ionicons name="calendar-outline" size={16} color="#8E8E93" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.rangeInput}
                      onPress={() => openFilterEndPicker(filterStartDate || new Date())}
                    >
                      <Text style={styles.rangeText}>
                        {formatDateOnly(filterEndDate || new Date())}
                      </Text>
                      <Ionicons name="calendar-outline" size={16} color="#8E8E93" />
                    </TouchableOpacity>
                    {filterType === "RANGE" && (
  <TouchableOpacity
    onPress={() => setShowFilterMenu(false)} // filtreyi uygula
  >
   
  </TouchableOpacity>
)}
                  </View>
                </View>

              )}
            </View>
          </View>
        </View>
      </View>

      {/* Görev Listesi */}
    <FlatList
  data={sortTasks(filterTasksByType(filterTasksByDate(tasks)))}
  keyExtractor={(item) => item.id}
  renderItem={renderItem}
  contentContainerStyle={{ paddingBottom: 100 }}
/>

{confirmVisible && (
  <View style={styles.modalOverlay}>
    <View style={[styles.modalBox, { borderLeftColor: "#FF3B30" }]}>

      <Text style={styles.modalText}>
        Bu görevi silmek istediğinize emin misiniz?
      </Text>

      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        
        <TouchableOpacity
          style={[styles.modalButton, { backgroundColor: "#8E8E93", flex: 1, marginRight: 5 }]}
          onPress={() => setConfirmVisible(false)}
        >
          <Text style={styles.modalButtonText}>Vazgeç</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modalButton, { backgroundColor: "#FF3B30", flex: 1, marginLeft: 5 }]}
          onPress={confirmDelete}
        >
          <Text style={styles.modalButtonText}>Sil</Text>
        </TouchableOpacity>

      </View>

    </View>
  </View>
)}
{alertVisible && (
  <View style={styles.modalOverlay}>
    <View style={[
      styles.modalBox,
      alertType === "error" && { borderLeftColor: "#FF3B30" },
      alertType === "warning" && { borderLeftColor: "#FF9500" },
      alertType === "info" && { borderLeftColor: "#007AFF" },
    ]}>
      
      <Text style={styles.modalText}>{alertMessage}</Text>

      <TouchableOpacity
        style={styles.modalButton}
        onPress={() => setAlertVisible(false)}
      >
        <Text style={styles.modalButtonText}>Tamam</Text>
      </TouchableOpacity>

    </View>
  </View>
)}
    </KeyboardAvoidingView>
  </View>
);
} 

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#F2F2F7",
  },
  header: {
    textAlign:'center',
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 16,
    color: "#000",
  },
  subHeader: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
  },
  inputSection: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    fontSize: 16,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  miniButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginRight: 8,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  taskContainer: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  taskHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  completedText: {
    textDecorationLine: "line-through",
    color: "#8E8E93",
  },
  detailsPanel: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
  },
  detailText: {
    fontSize: 14,
    marginBottom: 4,
    color: "#1C1C1E",
  },
  bold: {
    fontWeight: "600",
  },
  taskButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
  },
  listHeaderContainer: {
    marginBottom: 10,
  },
  listHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#E5E5EA",
  },
  filterText: {
    marginRight: 4,
    fontSize: 14,
    color: "#1C1C1E",
  },
  overlay: {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 1, // dropdown'un altında kalacak
},

filterRow: {
  flexDirection: "row",
  justifyContent: "flex-start",
  gap: 8,
  marginBottom: 10,
},

dropdownWrapper: {
  position: "relative", 
  zIndex:999,
}, 

  dropdown: {
    position:'absolute',
    top:'100%',
    right:0,
    zIndex:1000,
    elevation:5,
    marginTop: 4,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    width: 280,
  },
  dropdownItem: {
    fontSize: 14,
    paddingVertical: 6,
    paddingHorizontal: 8,
    color: "#1C1C1E",
  },
  dateTab: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E5E5EA",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  dateTabText: {
    fontSize: 14,
    color: "#1C1C1E",
  },

rangeContainer: {
  flexDirection: "row",
  justifyContent: 'space-between',
  gap: 8,
  marginVertical: 8,
  paddingHorizontal:5,
  width: '100%',
},

rangeInput: {
  flex: 1,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: "#F2F2F7",
  paddingVertical: 8,
  paddingHorizontal: 10,
  borderRadius: 8,
  //minWidth: 100,
},

rangeText: {
  fontSize: 12,
  color: "#1C1C1E",
  textAlign:'auto',
},
taskStartDate: {
  fontSize: 12,
  color: "#8E8E93",
  marginLeft: 6,  // başlıktan biraz boşluk
},

modalOverlay: {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "rgba(0,0,0,0.4)",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 9999,
},

modalBox: {
  width: "80%",
  backgroundColor: "#fff",
  borderRadius: 12,
  padding: 20,
  borderLeftWidth: 6,
  borderLeftColor: "#007AFF",
  shadowColor: "#000",
  shadowOpacity: 0.2,
  shadowRadius: 10,
  elevation: 10,
},

modalText: {
  fontSize: 16,
  color: "#1C1C1E",
  marginBottom: 15,
},

modalButton: {
  backgroundColor: "#007AFF",
  paddingVertical: 10,
  borderRadius: 8,
  alignItems: "center",
},

modalButtonText: {
  color: "#fff",
  fontWeight: "600",
},
});